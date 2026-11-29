use ordering_rs::application::dtos::order::order_dto::{
    OrderLineDto, OrderSummaryDto, PlaceOrderCommand, PlaceOrderLineInput,
};
use ordering_rs::application::ports::events::domain_event_publisher::DomainEventPublisher;
use ordering_rs::application::ports::inventory::inventory_port::{
    InventoryPort, ReserveStockItem,
};
use ordering_rs::application::ports::payment::payment_port::PaymentPort;
use ordering_rs::application::services::order::order_service::{
    OrderApplicationService, OrderUseCases,
};
use ordering_rs::domain::entities::order::order::{DomainEvent, Order, OrderLine, OrderStatus};
use ordering_rs::domain::repositories::order::order_repository::OrderRepository;
use ordering_rs::domain::shared::errors::{DomainError, InfrastructureError, OrderError};
use ordering_rs::domain::shared::result::DomainResult;
use ordering_rs::domain::value_objects::order::quantity::Quantity;
use ordering_rs::domain::value_objects::shared::identifiers::{CustomerId, OrderId, ProductId};
use ordering_rs::domain::value_objects::shared::money::{
    add_money, create_money, multiply_money, Currency, Money,
};
use ordering_rs::infrastructure::drivers::http::http_driver::HttpJsonDriver;
use ordering_rs::infrastructure::drivers::kv::kv_driver::KeyValueStorageDriver;
use ordering_rs::infrastructure::gateways::events::logging_event_publisher::{
    format_domain_event, LoggingEventPublisher,
};
use ordering_rs::infrastructure::gateways::inventory::inventory_gateway::{
    extract_http_status, InventoryGateway,
};
use ordering_rs::infrastructure::gateways::payment::payment_gateway::PaymentGateway;
use ordering_rs::infrastructure::mappers::order::order_mapper::{
    decode_order_record, encode_order_record,
};
use ordering_rs::infrastructure::repositories::order::driver_order_repository::DriverOrderRepository;
use ordering_rs::presentation::controllers::order::order_controller::serve_single_connection;
use ordering_rs::presentation::i18n::en::{OrderMessages, EN_MESSAGES};
use ordering_rs::presentation::i18n::ja::JA_MESSAGES;
use std::collections::HashMap;
use std::io::{self, ErrorKind, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::process::Command;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::thread;

#[derive(Clone)]
struct InMemoryRepo {
    data: Arc<Mutex<HashMap<String, Order>>>,
    fail_save: Arc<Mutex<bool>>,
    fail_find: Arc<Mutex<bool>>,
}

impl InMemoryRepo {
    fn new() -> Self {
        Self {
            data: Arc::new(Mutex::new(HashMap::new())),
            fail_save: Arc::new(Mutex::new(false)),
            fail_find: Arc::new(Mutex::new(false)),
        }
    }

    fn set_fail_save(&self, value: bool) {
        *self.fail_save.lock().unwrap() = value;
    }

    fn set_fail_find(&self, value: bool) {
        *self.fail_find.lock().unwrap() = value;
    }

    fn insert(&self, order: Order) {
        self.data
            .lock()
            .unwrap()
            .insert(order.id().value().to_string(), order);
    }
}

impl OrderRepository for InMemoryRepo {
    fn save(&self, order: &Order) -> DomainResult<(), InfrastructureError> {
        if *self.fail_save.lock().unwrap() {
            return DomainResult::Err(InfrastructureError::new("REPOSITORY_ERROR", "db down"));
        }
        self.data
            .lock()
            .unwrap()
            .insert(order.id().value().to_string(), order.clone());
        DomainResult::Ok(())
    }

    fn find_by_id(&self, order_id: &OrderId) -> DomainResult<Order, InfrastructureError> {
        if *self.fail_find.lock().unwrap() {
            return DomainResult::Err(InfrastructureError::new("REPOSITORY_ERROR", "db down"));
        }
        match self.data.lock().unwrap().get(order_id.value()) {
            Some(order) => DomainResult::Ok(order.clone()),
            None => DomainResult::Err(InfrastructureError::new("ORDER_NOT_FOUND", "missing")),
        }
    }
}

#[derive(Clone)]
struct StubInv {
    reserve_error: Option<InfrastructureError>,
    release_error: Option<InfrastructureError>,
    released: Arc<Mutex<Vec<String>>>,
}

impl StubInv {
    fn ok() -> Self {
        Self {
            reserve_error: None,
            release_error: None,
            released: Arc::new(Mutex::new(Vec::new())),
        }
    }

    fn with_errors(
        reserve_error: Option<InfrastructureError>,
        release_error: Option<InfrastructureError>,
    ) -> Self {
        Self {
            reserve_error,
            release_error,
            released: Arc::new(Mutex::new(Vec::new())),
        }
    }
}

impl InventoryPort for StubInv {
    fn reserve_stock(
        &self,
        _: &OrderId,
        _: &[ReserveStockItem],
    ) -> DomainResult<(), InfrastructureError> {
        match &self.reserve_error {
            Some(error) => DomainResult::Err(error.clone()),
            None => DomainResult::Ok(()),
        }
    }

    fn release_stock(
        &self,
        order_id: &OrderId,
        _: &[ReserveStockItem],
    ) -> DomainResult<(), InfrastructureError> {
        match &self.release_error {
            Some(error) => DomainResult::Err(error.clone()),
            None => {
                self.released
                    .lock()
                    .unwrap()
                    .push(order_id.value().to_string());
                DomainResult::Ok(())
            }
        }
    }
}

#[derive(Clone)]
struct StubPay {
    charge_error: Option<InfrastructureError>,
    refund_error: Option<InfrastructureError>,
    refunded: Arc<Mutex<Vec<String>>>,
}

impl StubPay {
    fn ok() -> Self {
        Self {
            charge_error: None,
            refund_error: None,
            refunded: Arc::new(Mutex::new(Vec::new())),
        }
    }

    fn with_errors(
        charge_error: Option<InfrastructureError>,
        refund_error: Option<InfrastructureError>,
    ) -> Self {
        Self {
            charge_error,
            refund_error,
            refunded: Arc::new(Mutex::new(Vec::new())),
        }
    }
}

impl PaymentPort for StubPay {
    fn charge(&self, _: &OrderId, _: Money) -> DomainResult<(), InfrastructureError> {
        match &self.charge_error {
            Some(error) => DomainResult::Err(error.clone()),
            None => DomainResult::Ok(()),
        }
    }

    fn refund(&self, order_id: &OrderId, _: Money) -> DomainResult<(), InfrastructureError> {
        match &self.refund_error {
            Some(error) => DomainResult::Err(error.clone()),
            None => {
                self.refunded
                    .lock()
                    .unwrap()
                    .push(order_id.value().to_string());
                DomainResult::Ok(())
            }
        }
    }
}

#[derive(Clone)]
struct RecordingPublisher {
    fail: bool,
    published: Arc<Mutex<Vec<DomainEvent>>>,
}

impl RecordingPublisher {
    fn new(fail: bool) -> Self {
        Self {
            fail,
            published: Arc::new(Mutex::new(Vec::new())),
        }
    }
}

impl DomainEventPublisher for RecordingPublisher {
    fn publish(&self, events: &[DomainEvent]) -> DomainResult<(), InfrastructureError> {
        if self.fail {
            return DomainResult::Err(InfrastructureError::new(
                "EVENT_PUBLISH_FAILED",
                "bus down",
            ));
        }
        self.published
            .lock()
            .unwrap()
            .extend(events.iter().cloned());
        DomainResult::Ok(())
    }
}

#[derive(Clone)]
struct MockKv {
    data: Arc<Mutex<HashMap<String, String>>>,
    put_err: Arc<Mutex<bool>>,
    get_err: Arc<Mutex<bool>>,
}

impl MockKv {
    fn new() -> Self {
        Self {
            data: Arc::new(Mutex::new(HashMap::new())),
            put_err: Arc::new(Mutex::new(false)),
            get_err: Arc::new(Mutex::new(false)),
        }
    }

    fn with_errors(put_err: bool, get_err: bool) -> Self {
        Self {
            data: Arc::new(Mutex::new(HashMap::new())),
            put_err: Arc::new(Mutex::new(put_err)),
            get_err: Arc::new(Mutex::new(get_err)),
        }
    }
}

impl KeyValueStorageDriver for MockKv {
    fn put(&self, key: &str, payload: &str) -> io::Result<()> {
        if *self.put_err.lock().unwrap() {
            return Err(io::Error::new(ErrorKind::Other, "disk full"));
        }
        self.data
            .lock()
            .unwrap()
            .insert(key.to_string(), payload.to_string());
        Ok(())
    }

    fn get(&self, key: &str) -> io::Result<String> {
        if *self.get_err.lock().unwrap() {
            return Err(io::Error::new(ErrorKind::Other, "disk io"));
        }
        self.data
            .lock()
            .unwrap()
            .get(key)
            .cloned()
            .ok_or_else(|| io::Error::new(ErrorKind::NotFound, "missing"))
    }
}

struct MockHttp {
    response: Result<String, String>,
}

impl HttpJsonDriver for MockHttp {
    fn post_json_raw(&self, _: &str, _: &str) -> Result<String, String> {
        self.response.clone()
    }
}

struct MockWebUseCases {
    place_res: Arc<Mutex<DomainResult<OrderSummaryDto, OrderError>>>,
    confirm_res: Arc<Mutex<DomainResult<OrderSummaryDto, OrderError>>>,
    cancel_res: Arc<Mutex<DomainResult<OrderSummaryDto, OrderError>>>,
    get_res: Arc<Mutex<DomainResult<OrderSummaryDto, OrderError>>>,
    last_place: Arc<Mutex<Option<PlaceOrderCommand>>>,
}

impl OrderUseCases for MockWebUseCases {
    fn place_order(&self, cmd: PlaceOrderCommand) -> DomainResult<OrderSummaryDto, OrderError> {
        *self.last_place.lock().unwrap() = Some(cmd);
        self.place_res.lock().unwrap().clone()
    }

    fn confirm_order(&self, _: &str) -> DomainResult<OrderSummaryDto, OrderError> {
        self.confirm_res.lock().unwrap().clone()
    }

    fn cancel_order(&self, _: &str) -> DomainResult<OrderSummaryDto, OrderError> {
        self.cancel_res.lock().unwrap().clone()
    }

    fn get_order(&self, _: &str) -> DomainResult<OrderSummaryDto, OrderError> {
        self.get_res.lock().unwrap().clone()
    }
}

fn unwrap_ok<T: std::fmt::Debug, E: std::fmt::Debug>(result: DomainResult<T, E>) -> T {
    match result {
        DomainResult::Ok(value) => value,
        DomainResult::Err(error) => panic!("expected Ok, got {:?}", error),
    }
}

fn unwrap_err<T: std::fmt::Debug, E: std::fmt::Debug>(result: DomainResult<T, E>) -> E {
    match result {
        DomainResult::Ok(value) => panic!("expected Err, got {:?}", value),
        DomainResult::Err(error) => error,
    }
}

fn order_id(value: &str) -> OrderId {
    unwrap_ok(OrderId::new(value))
}

fn customer_id(value: &str) -> CustomerId {
    unwrap_ok(CustomerId::new(value))
}

fn product_id(value: &str) -> ProductId {
    unwrap_ok(ProductId::new(value))
}

fn quantity(value: i64) -> Quantity {
    unwrap_ok(Quantity::new(value))
}

fn money(amount: i64, currency: Currency) -> Money {
    unwrap_ok(Money::new(amount, currency))
}

fn line(product: &str, count: i64, amount: i64, currency: Currency) -> OrderLine {
    OrderLine::new(product_id(product), quantity(count), money(amount, currency))
}

fn draft_order(id: &str) -> Order {
    unwrap_ok(Order::create(
        order_id(id),
        customer_id("CUST-1"),
        vec![line("PROD-1", 2, 500, Currency::JPY)],
    ))
}

fn sample_order() -> Order {
    unwrap_ok(Order::create(
        order_id("ORD-100"),
        customer_id("CUST-1"),
        vec![line("PROD-1", 3, 200, Currency::JPY)],
    ))
}

fn valid_cmd(id: &str) -> PlaceOrderCommand {
    PlaceOrderCommand {
        order_id: id.to_string(),
        customer_id: "CUST-1".to_string(),
        lines: vec![PlaceOrderLineInput {
            product_id: "P1".to_string(),
            quantity: 2,
            unit_amount: 500,
            currency: "JPY".to_string(),
        }],
    }
}

fn web_dto(
    order_id: &str,
    status: OrderStatus,
    version: i64,
    can_confirm: bool,
    can_cancel: bool,
) -> OrderSummaryDto {
    OrderSummaryDto {
        order_id: order_id.to_string(),
        customer_id: "CUST-9".to_string(),
        status,
        version,
        total: money(2400, Currency::JPY),
        can_confirm,
        can_cancel,
        lines: vec![OrderLineDto {
            product_id: "BOOK-A".to_string(),
            quantity: 2,
            unit_price: money(1200, Currency::JPY),
        }],
    }
}

/// UT-ORD-001 UT-ORD-002 UT-ORD-003 UT-ORD-004 UT-ORD-005 UT-ORD-006 UT-ORD-032 UT-ORD-038 UT-ORD-053 UT-ORD-054
#[test]
fn domain_value_objects_validate() {
    assert_eq!(unwrap_err(OrderId::new(" ")).code, "INVALID_ORDER_ID");
    let oid = unwrap_ok(OrderId::new(" ORD-1 "));
    assert_eq!(oid.value(), "ORD-1");
    assert_eq!(unwrap_err(CustomerId::new("")).code, "INVALID_CUSTOMER_ID");
    assert_eq!(unwrap_ok(CustomerId::new(" CUST-1 ")).value(), "CUST-1");
    assert_eq!(unwrap_err(ProductId::new("")).code, "INVALID_PRODUCT_ID");
    assert_eq!(unwrap_ok(ProductId::new(" PROD-1 ")).value(), "PROD-1");

    assert_eq!(unwrap_err(Quantity::new(0)).code, "INVALID_QUANTITY");
    assert_eq!(unwrap_err(Quantity::new(101)).code, "INVALID_QUANTITY");
    assert_eq!(unwrap_ok(Quantity::new(1)).value(), 1);
    assert_eq!(unwrap_ok(Quantity::new(100)).value(), 100);

    assert_eq!(
        unwrap_err(Money::new(-1, Currency::JPY)).code,
        "INVALID_MONEY_AMOUNT"
    );
    assert_eq!(unwrap_ok(Money::new(0, Currency::JPY)).amount(), 0);
    assert_eq!(unwrap_ok(Money::new(500, Currency::JPY)).amount(), 500);
    assert_eq!(unwrap_ok(Money::new(5, Currency::USD)).amount(), 5);
    assert_eq!(
        unwrap_err(Currency::from_str("EUR")).code,
        "CURRENCY_MISMATCH"
    );

    let jpy = money(500, Currency::JPY);
    let usd = money(5, Currency::USD);
    let subtotal = unwrap_ok(multiply_money(&jpy, 2));
    assert_eq!(subtotal.amount(), 1000);
    assert_eq!(unwrap_err(add_money(&jpy, &usd)).code, "CURRENCY_MISMATCH");
    assert_eq!(unwrap_ok(add_money(&jpy, &subtotal)).amount(), 1500);

    // Value-object factories reject invalid construction.
    assert_eq!(unwrap_err(OrderId::new("")).code, "INVALID_ORDER_ID");
    assert_eq!(unwrap_err(CustomerId::new("")).code, "INVALID_CUSTOMER_ID");
    assert_eq!(unwrap_err(ProductId::new("")).code, "INVALID_PRODUCT_ID");
    assert_eq!(unwrap_err(Quantity::new(0)).code, "INVALID_QUANTITY");
    assert_eq!(
        unwrap_err(Money::new(-1, Currency::JPY)).code,
        "INVALID_MONEY_AMOUNT"
    );
    assert_eq!(
        unwrap_err(Currency::from_str("EUR")).code,
        "CURRENCY_MISMATCH"
    );

    // Value-object equality uses all attributes.
    assert_eq!(order_id("A"), order_id("A"));
    assert_ne!(order_id("A"), order_id("B"));
    assert_eq!(customer_id("A"), customer_id("A"));
    assert_eq!(product_id("A"), product_id("A"));
    assert_eq!(quantity(1), quantity(1));
    assert_ne!(quantity(1), quantity(2));
    assert_eq!(money(1, Currency::JPY), money(1, Currency::JPY));
    assert_ne!(money(1, Currency::JPY), money(1, Currency::USD));

    assert!(matches!(
        create_money(10, Currency::JPY),
        DomainResult::Ok(_)
    ));
    assert_eq!(
        unwrap_err(create_money(-1, Currency::JPY)).code,
        "INVALID_MONEY_AMOUNT"
    );

    let max = money(i64::MAX, Currency::JPY);
    assert_eq!(
        unwrap_err(max.add(&money(1, Currency::JPY))).code,
        "INVALID_MONEY_AMOUNT"
    );
    assert_eq!(
        unwrap_err(max.multiply(2)).code,
        "INVALID_MONEY_AMOUNT"
    );
}

/// UT-ORD-007 UT-ORD-008 UT-ORD-009 UT-ORD-010 UT-ORD-011 UT-ORD-037 UT-ORD-039 UT-ORD-052
#[test]
fn order_create_validates_invariants() {
    let oid = order_id("ORD-1");
    let cid = customer_id("CUST-1");

    assert_eq!(
        unwrap_err(Order::create(oid.clone(), cid.clone(), vec![])).code,
        "EMPTY_ORDER_LINES"
    );

    let six: Vec<OrderLine> = (0..6)
        .map(|index| line(&format!("P{}", index), 2, 500, Currency::JPY))
        .collect();
    assert_eq!(
        unwrap_err(Order::create(oid.clone(), cid.clone(), six)).code,
        "TOO_MANY_ORDER_LINES"
    );

    assert_eq!(
        unwrap_err(Order::create(
            oid.clone(),
            cid.clone(),
            vec![
                line("P1", 2, 500, Currency::JPY),
                line("P1", 2, 500, Currency::JPY)
            ]
        ))
        .code,
        "DUPLICATE_PRODUCT"
    );
    assert_eq!(
        unwrap_err(Order::create(
            oid.clone(),
            cid.clone(),
            vec![
                line("P1", 2, 500, Currency::JPY),
                line("P2", 2, 5, Currency::USD)
            ]
        ))
        .code,
        "CURRENCY_MISMATCH"
    );

    let order = unwrap_ok(Order::create(
        oid,
        cid,
        vec![line("PROD-1", 2, 500, Currency::JPY)],
    ));
    assert_eq!(order.status(), OrderStatus::Draft);
    assert_eq!(order.version(), 0);
    assert_eq!(unwrap_ok(order.total_amount()).amount(), 1000);

    // OrderLine is an aggregate-internal Value Object exposed through
    // read-only accessors. Rust's privacy prevents forged values.
    let stored_line = &order.lines()[0];
    assert_eq!(stored_line.product_id().value(), "PROD-1");
    assert_eq!(stored_line.quantity().value(), 2);
    assert_eq!(stored_line.unit_price().amount(), 500);
    assert_eq!(stored_line.unit_price().currency(), Currency::JPY);

    let half = i64::MAX / 2 + 1;
    let huge = unwrap_ok(Order::create(
        order_id("ORD-SUM"),
        customer_id("CUST-1"),
        vec![
            line("P1", 1, half, Currency::JPY),
            line("P2", 1, half, Currency::JPY),
        ],
    ));
    assert_eq!(
        unwrap_err(huge.total_amount()).code,
        "INVALID_MONEY_AMOUNT"
    );
}

/// UT-ORD-012 UT-ORD-013 UT-ORD-035 UT-ORD-036 UT-ORD-063
#[test]
fn order_transitions_and_event_lifecycle() {
    let draft = draft_order("ORD-1");
    assert!(draft.can_confirm());
    assert!(draft.can_cancel());

    let mut confirmed = unwrap_ok(draft.confirm());
    assert_eq!(confirmed.status(), OrderStatus::Confirmed);
    assert!(!confirmed.can_confirm());
    assert!(confirmed.can_cancel());
    let events = confirmed.pull_events();
    assert_eq!(events.len(), 1);
    assert_eq!(events[0].event_type(), "OrderConfirmedEvent");
    assert!(confirmed.pull_events().is_empty());
    assert_eq!(
        unwrap_err(confirmed.confirm()).code,
        "INVALID_ORDER_STATE"
    );

    let mut fresh_confirmed = unwrap_ok(draft_order("ORD-1").confirm());
    fresh_confirmed.clear_events();
    assert!(fresh_confirmed.pull_events().is_empty());

    let mut cancelled = unwrap_ok(confirmed.cancel());
    assert_eq!(cancelled.status(), OrderStatus::Cancelled);
    assert!(!cancelled.can_confirm());
    assert!(!cancelled.can_cancel());
    let cancel_events = cancelled.pull_events();
    assert_eq!(cancel_events.len(), 1);
    assert_eq!(cancel_events[0].event_type(), "OrderCancelledEvent");
    assert_eq!(
        unwrap_err(cancelled.cancel()).code,
        "INVALID_ORDER_STATE"
    );

    let half = i64::MAX / 2 + 1;
    let huge = unwrap_ok(Order::create(
        order_id("ORD-CONFIRM-OVERFLOW"),
        customer_id("CUST-1"),
        vec![
            line("P1", 1, half, Currency::JPY),
            line("P2", 1, half, Currency::JPY),
        ],
    ));
    assert_eq!(unwrap_err(huge.confirm()).code, "INVALID_MONEY_AMOUNT");
}

/// UT-ORD-033 UT-ORD-034
#[test]
fn order_create_and_reconstitute_are_separate() {
    let oid = order_id("ORD-1");
    let cid = customer_id("CUST-1");
    let lines = vec![line("PROD-1", 2, 500, Currency::JPY)];

    let created = unwrap_ok(Order::create(oid.clone(), cid.clone(), lines.clone()));
    assert_eq!(created.status(), OrderStatus::Draft);
    assert_eq!(created.version(), 0);
    let mut created_for_pull = created.clone();
    assert!(created_for_pull.pull_events().is_empty());

    let confirmed = unwrap_ok(Order::reconstitute(
        oid.clone(),
        cid.clone(),
        lines.clone(),
        OrderStatus::Confirmed,
        1,
    ));
    assert_eq!(confirmed.status(), OrderStatus::Confirmed);
    assert_eq!(confirmed.version(), 1);
    let mut confirmed_for_pull = confirmed.clone();
    assert!(confirmed_for_pull.pull_events().is_empty());

    assert_eq!(
        unwrap_err(Order::reconstitute(
            oid.clone(),
            cid.clone(),
            vec![],
            OrderStatus::Draft,
            0
        ))
        .code,
        "EMPTY_ORDER_LINES"
    );
    assert_eq!(
        unwrap_err(Order::reconstitute(
            oid.clone(),
            cid.clone(),
            lines.clone(),
            OrderStatus::Draft,
            -1
        ))
        .code,
        "INVALID_ORDER_STATE"
    );

    let draft = draft_order("ORD-SAME");
    let same_id = unwrap_ok(Order::reconstitute(
        order_id("ORD-SAME"),
        customer_id("CUST-1"),
        vec![line("PROD-1", 2, 500, Currency::JPY)],
        OrderStatus::Confirmed,
        1,
    ));
    let other = draft_order("ORD-OTHER");
    assert_eq!(draft, same_id);
    assert_ne!(draft, other);
}

/// UT-ORD-021 UT-ORD-022 UT-ORD-023 UT-ORD-047
#[test]
fn application_place_order() {
    let repo = InMemoryRepo::new();
    let publisher = RecordingPublisher::new(false);
    let service = OrderApplicationService::new(
        repo.clone(),
        StubInv::ok(),
        StubPay::ok(),
        publisher.clone(),
    );

    let placed = unwrap_ok(service.place_order(valid_cmd("ORD-1")));
    assert_eq!(placed.status, OrderStatus::Draft);
    assert_eq!(placed.version, 0);
    assert_eq!(placed.total.amount(), 1000);
    assert!(placed.can_confirm);
    assert!(placed.can_cancel);
    assert!(publisher.published.lock().unwrap().is_empty());

    assert_eq!(
        unwrap_err(service.place_order(PlaceOrderCommand {
            order_id: "".into(),
            customer_id: "C1".into(),
            lines: vec![],
        }))
        .code(),
        "INVALID_ORDER_ID"
    );
    assert_eq!(
        unwrap_err(service.place_order(PlaceOrderCommand {
            order_id: "O1".into(),
            customer_id: "".into(),
            lines: vec![],
        }))
        .code(),
        "INVALID_CUSTOMER_ID"
    );
    assert_eq!(
        unwrap_err(service.place_order(PlaceOrderCommand {
            order_id: "O1".into(),
            customer_id: "C1".into(),
            lines: vec![PlaceOrderLineInput {
                product_id: "".into(),
                quantity: 1,
                unit_amount: 10,
                currency: "JPY".into(),
            }],
        }))
        .code(),
        "INVALID_PRODUCT_ID"
    );
    assert_eq!(
        unwrap_err(service.place_order(PlaceOrderCommand {
            order_id: "O1".into(),
            customer_id: "C1".into(),
            lines: vec![PlaceOrderLineInput {
                product_id: "P1".into(),
                quantity: 0,
                unit_amount: 10,
                currency: "JPY".into(),
            }],
        }))
        .code(),
        "INVALID_QUANTITY"
    );
    assert_eq!(
        unwrap_err(service.place_order(PlaceOrderCommand {
            order_id: "O1".into(),
            customer_id: "C1".into(),
            lines: vec![PlaceOrderLineInput {
                product_id: "P1".into(),
                quantity: 1,
                unit_amount: -1,
                currency: "JPY".into(),
            }],
        }))
        .code(),
        "INVALID_MONEY_AMOUNT"
    );
    assert_eq!(
        unwrap_err(service.place_order(PlaceOrderCommand {
            order_id: "O1".into(),
            customer_id: "C1".into(),
            lines: vec![PlaceOrderLineInput {
                product_id: "P1".into(),
                quantity: 1,
                unit_amount: 10,
                currency: "".into(),
            }],
        }))
        .code(),
        "CURRENCY_MISMATCH"
    );
    assert_eq!(
        unwrap_err(service.place_order(PlaceOrderCommand {
            order_id: "O1".into(),
            customer_id: "C1".into(),
            lines: vec![],
        }))
        .code(),
        "EMPTY_ORDER_LINES"
    );

    let failing_repo = InMemoryRepo::new();
    failing_repo.set_fail_save(true);
    let service = OrderApplicationService::new(
        failing_repo,
        StubInv::ok(),
        StubPay::ok(),
        RecordingPublisher::new(false),
    );
    assert_eq!(
        unwrap_err(service.place_order(valid_cmd("ORD-2"))).code(),
        "REPOSITORY_ERROR"
    );

    let service = OrderApplicationService::new(
        InMemoryRepo::new(),
        StubInv::ok(),
        StubPay::ok(),
        RecordingPublisher::new(true),
    );
    assert_eq!(
        unwrap_err(service.place_order(valid_cmd("ORD-3"))).code(),
        "EVENT_PUBLISH_FAILED"
    );
}

/// UT-ORD-024 UT-ORD-057
#[test]
fn application_get_order() {
    let repo = InMemoryRepo::new();
    let service = OrderApplicationService::new(
        repo.clone(),
        StubInv::ok(),
        StubPay::ok(),
        RecordingPublisher::new(false),
    );
    unwrap_ok(service.place_order(valid_cmd("ORD-1")));
    assert_eq!(unwrap_err(service.get_order("")).code(), "INVALID_ORDER_ID");
    assert_eq!(
        unwrap_err(service.get_order("NO-SUCH")).code(),
        "ORDER_NOT_FOUND"
    );
    assert_eq!(unwrap_ok(service.get_order("ORD-1")).order_id, "ORD-1");

    let huge = unwrap_ok(Order::reconstitute(
        order_id("ORD-HUGE"),
        customer_id("CUST-1"),
        vec![line("P1", 2, i64::MAX, Currency::JPY)],
        OrderStatus::Draft,
        0,
    ));
    repo.insert(huge);
    assert_eq!(
        unwrap_err(service.get_order("ORD-HUGE")).code(),
        "INVALID_MONEY_AMOUNT"
    );

    let failing_repo = InMemoryRepo::new();
    failing_repo.set_fail_find(true);
    let service = OrderApplicationService::new(
        failing_repo,
        StubInv::ok(),
        StubPay::ok(),
        RecordingPublisher::new(false),
    );
    assert_eq!(
        unwrap_err(service.get_order("ORD-1")).code(),
        "REPOSITORY_ERROR"
    );
}

/// UT-ORD-025 UT-ORD-042
#[test]
fn application_confirm_success_and_publish_failure() {
    let repo = InMemoryRepo::new();
    let publisher = RecordingPublisher::new(false);
    let service = OrderApplicationService::new(
        repo.clone(),
        StubInv::ok(),
        StubPay::ok(),
        publisher.clone(),
    );
    unwrap_ok(service.place_order(valid_cmd("ORD-1")));
    let confirmed = unwrap_ok(service.confirm_order("ORD-1"));
    assert_eq!(confirmed.status, OrderStatus::Confirmed);
    assert!(!confirmed.can_confirm);
    assert_eq!(publisher.published.lock().unwrap().len(), 1);
    assert_eq!(
        publisher.published.lock().unwrap()[0].event_type(),
        "OrderConfirmedEvent"
    );

    let service = OrderApplicationService::new(
        InMemoryRepo::new(),
        StubInv::ok(),
        StubPay::ok(),
        RecordingPublisher::new(true),
    );
    let _ = service.place_order(valid_cmd("ORD-2"));
    assert_eq!(
        unwrap_err(service.confirm_order("ORD-2")).code(),
        "EVENT_PUBLISH_FAILED"
    );
}

/// UT-ORD-026 UT-ORD-058
#[test]
fn application_confirm_rejects_and_read_failure() {
    let repo = InMemoryRepo::new();
    let service = OrderApplicationService::new(
        repo.clone(),
        StubInv::ok(),
        StubPay::ok(),
        RecordingPublisher::new(false),
    );
    assert_eq!(
        unwrap_err(service.confirm_order("")).code(),
        "INVALID_ORDER_ID"
    );
    assert_eq!(
        unwrap_err(service.confirm_order("NO-SUCH")).code(),
        "ORDER_NOT_FOUND"
    );
    unwrap_ok(service.place_order(valid_cmd("ORD-1")));
    unwrap_ok(service.confirm_order("ORD-1"));
    assert_eq!(
        unwrap_err(service.confirm_order("ORD-1")).code(),
        "INVALID_ORDER_STATE"
    );

    let failing_repo = InMemoryRepo::new();
    failing_repo.set_fail_find(true);
    let service = OrderApplicationService::new(
        failing_repo,
        StubInv::ok(),
        StubPay::ok(),
        RecordingPublisher::new(false),
    );
    assert_eq!(
        unwrap_err(service.confirm_order("ORD-1")).code(),
        "REPOSITORY_ERROR"
    );
}

/// UT-ORD-040 UT-ORD-041 UT-ORD-046 UT-ORD-048 UT-ORD-055 UT-ORD-064
#[test]
fn application_confirm_compensation() {
    let repo = InMemoryRepo::new();
    let inventory = StubInv::ok();
    let payment = StubPay::with_errors(
        Some(InfrastructureError::new("PAYMENT_DECLINED", "declined")),
        None,
    );
    let service = OrderApplicationService::new(
        repo.clone(),
        inventory.clone(),
        payment,
        RecordingPublisher::new(false),
    );
    unwrap_ok(service.place_order(valid_cmd("ORD-1")));
    assert_eq!(
        unwrap_err(service.confirm_order("ORD-1")).code(),
        "PAYMENT_DECLINED"
    );
    assert_eq!(
        inventory.released.lock().unwrap().as_slice(),
        &["ORD-1".to_string()]
    );
    assert_eq!(
        unwrap_ok(service.get_order("ORD-1")).status,
        OrderStatus::Draft
    );

    let repo = InMemoryRepo::new();
    let payment = StubPay::ok();
    let service = OrderApplicationService::new(
        repo.clone(),
        StubInv::ok(),
        payment.clone(),
        RecordingPublisher::new(false),
    );
    unwrap_ok(service.place_order(valid_cmd("ORD-2")));
    repo.set_fail_save(true);
    assert_eq!(
        unwrap_err(service.confirm_order("ORD-2")).code(),
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        payment.refunded.lock().unwrap().as_slice(),
        &["ORD-2".to_string()]
    );

    let repo = InMemoryRepo::new();
    let service = OrderApplicationService::new(
        repo.clone(),
        StubInv::with_errors(
            Some(InfrastructureError::new("INSUFFICIENT_STOCK", "no stock")),
            None,
        ),
        StubPay::ok(),
        RecordingPublisher::new(false),
    );
    unwrap_ok(service.place_order(valid_cmd("ORD-3")));
    assert_eq!(
        unwrap_err(service.confirm_order("ORD-3")).code(),
        "INSUFFICIENT_STOCK"
    );

    let repo = InMemoryRepo::new();
    let service = OrderApplicationService::new(
        repo.clone(),
        StubInv::with_errors(
            None,
            Some(InfrastructureError::new("EXTERNAL_TIMEOUT", "release failed")),
        ),
        StubPay::with_errors(
            Some(InfrastructureError::new("PAYMENT_DECLINED", "declined")),
            None,
        ),
        RecordingPublisher::new(false),
    );
    unwrap_ok(service.place_order(valid_cmd("ORD-4")));
    assert_eq!(
        unwrap_err(service.confirm_order("ORD-4")).code(),
        "EXTERNAL_TIMEOUT"
    );

    let repo = InMemoryRepo::new();
    let service = OrderApplicationService::new(
        repo.clone(),
        StubInv::ok(),
        StubPay::with_errors(
            None,
            Some(InfrastructureError::new("EXTERNAL_TIMEOUT", "refund failed")),
        ),
        RecordingPublisher::new(false),
    );
    unwrap_ok(service.place_order(valid_cmd("ORD-5")));
    repo.set_fail_save(true);
    assert_eq!(
        unwrap_err(service.confirm_order("ORD-5")).code(),
        "EXTERNAL_TIMEOUT"
    );

    let repo = InMemoryRepo::new();
    let huge = unwrap_ok(Order::reconstitute(
        order_id("ORD-HUGE"),
        customer_id("CUST-1"),
        vec![line("P1", 2, i64::MAX, Currency::JPY)],
        OrderStatus::Draft,
        0,
    ));
    repo.insert(huge);
    let service = OrderApplicationService::new(
        repo,
        StubInv::ok(),
        StubPay::ok(),
        RecordingPublisher::new(false),
    );
    assert_eq!(
        unwrap_err(service.confirm_order("ORD-HUGE")).code(),
        "INVALID_MONEY_AMOUNT"
    );
}

/// UT-ORD-043 UT-ORD-044 UT-ORD-045 UT-ORD-049 UT-ORD-050 UT-ORD-056 UT-ORD-059
#[test]
fn application_cancel() {
    let repo = InMemoryRepo::new();
    let service = OrderApplicationService::new(
        repo.clone(),
        StubInv::ok(),
        StubPay::ok(),
        RecordingPublisher::new(false),
    );
    unwrap_ok(service.place_order(valid_cmd("ORD-1")));
    let cancelled = unwrap_ok(service.cancel_order("ORD-1"));
    assert_eq!(cancelled.status, OrderStatus::Cancelled);
    assert!(!cancelled.can_cancel);

    let repo = InMemoryRepo::new();
    let inventory = StubInv::ok();
    let payment = StubPay::ok();
    let service = OrderApplicationService::new(
        repo.clone(),
        inventory.clone(),
        payment.clone(),
        RecordingPublisher::new(false),
    );
    unwrap_ok(service.place_order(valid_cmd("ORD-2")));
    unwrap_ok(service.confirm_order("ORD-2"));
    let cancelled = unwrap_ok(service.cancel_order("ORD-2"));
    assert_eq!(cancelled.status, OrderStatus::Cancelled);
    assert!(!cancelled.can_cancel);
    assert_eq!(
        inventory.released.lock().unwrap().as_slice(),
        &["ORD-2".to_string()]
    );
    assert_eq!(
        payment.refunded.lock().unwrap().as_slice(),
        &["ORD-2".to_string()]
    );

    let service = OrderApplicationService::new(
        InMemoryRepo::new(),
        StubInv::ok(),
        StubPay::ok(),
        RecordingPublisher::new(false),
    );
    assert_eq!(unwrap_err(service.cancel_order("")).code(), "INVALID_ORDER_ID");
    assert_eq!(
        unwrap_err(service.cancel_order("NO-SUCH")).code(),
        "ORDER_NOT_FOUND"
    );
    unwrap_ok(service.place_order(valid_cmd("ORD-3")));
    unwrap_ok(service.cancel_order("ORD-3"));
    assert_eq!(
        unwrap_err(service.cancel_order("ORD-3")).code(),
        "INVALID_ORDER_STATE"
    );

    let repo = InMemoryRepo::new();
    let service = OrderApplicationService::new(
        repo.clone(),
        StubInv::ok(),
        StubPay::ok(),
        RecordingPublisher::new(false),
    );
    unwrap_ok(service.place_order(valid_cmd("ORD-4")));
    unwrap_ok(service.confirm_order("ORD-4"));
    let release_fail = OrderApplicationService::new(
        repo.clone(),
        StubInv::with_errors(
            None,
            Some(InfrastructureError::new("EXTERNAL_TIMEOUT", "release failed")),
        ),
        StubPay::ok(),
        RecordingPublisher::new(false),
    );
    assert_eq!(
        unwrap_err(release_fail.cancel_order("ORD-4")).code(),
        "EXTERNAL_TIMEOUT"
    );
    let refund_fail = OrderApplicationService::new(
        repo.clone(),
        StubInv::ok(),
        StubPay::with_errors(
            None,
            Some(InfrastructureError::new("EXTERNAL_TIMEOUT", "refund failed")),
        ),
        RecordingPublisher::new(false),
    );
    assert_eq!(
        unwrap_err(refund_fail.cancel_order("ORD-4")).code(),
        "EXTERNAL_TIMEOUT"
    );

    let repo = InMemoryRepo::new();
    let service = OrderApplicationService::new(
        repo.clone(),
        StubInv::ok(),
        StubPay::ok(),
        RecordingPublisher::new(false),
    );
    unwrap_ok(service.place_order(valid_cmd("ORD-5")));
    repo.set_fail_save(true);
    assert_eq!(
        unwrap_err(service.cancel_order("ORD-5")).code(),
        "REPOSITORY_ERROR"
    );

    let repo = InMemoryRepo::new();
    let service = OrderApplicationService::new(
        repo.clone(),
        StubInv::ok(),
        StubPay::ok(),
        RecordingPublisher::new(true),
    );
    let _ = service.place_order(valid_cmd("ORD-6"));
    assert_eq!(
        unwrap_err(service.cancel_order("ORD-6")).code(),
        "EVENT_PUBLISH_FAILED"
    );

    let repo = InMemoryRepo::new();
    let huge = unwrap_ok(Order::reconstitute(
        order_id("ORD-HUGE"),
        customer_id("CUST-1"),
        vec![line("P1", 2, i64::MAX, Currency::JPY)],
        OrderStatus::Confirmed,
        1,
    ));
    repo.insert(huge);
    let service = OrderApplicationService::new(
        repo,
        StubInv::ok(),
        StubPay::ok(),
        RecordingPublisher::new(false),
    );
    assert_eq!(
        unwrap_err(service.cancel_order("ORD-HUGE")).code(),
        "INVALID_MONEY_AMOUNT"
    );

    let failing_repo = InMemoryRepo::new();
    failing_repo.set_fail_find(true);
    let service = OrderApplicationService::new(
        failing_repo,
        StubInv::ok(),
        StubPay::ok(),
        RecordingPublisher::new(false),
    );
    assert_eq!(
        unwrap_err(service.cancel_order("ORD-7")).code(),
        "REPOSITORY_ERROR"
    );
}

/// UT-ORD-060
#[test]
fn application_dto_exposes_version_and_transition_predicates() {
    let repo = InMemoryRepo::new();
    let service = OrderApplicationService::new(
        repo.clone(),
        StubInv::ok(),
        StubPay::ok(),
        RecordingPublisher::new(false),
    );
    unwrap_ok(service.place_order(valid_cmd("ORD-1")));
    let dto = unwrap_ok(service.get_order("ORD-1"));
    assert_eq!(dto.order_id, "ORD-1");
    assert_eq!(dto.customer_id, "CUST-1");
    assert_eq!(dto.status, OrderStatus::Draft);
    assert_eq!(dto.version, 0);
    assert!(dto.can_confirm);
    assert!(dto.can_cancel);
    assert_eq!(dto.lines.len(), 1);
    assert_eq!(dto.lines[0].product_id, "P1");
    assert_eq!(dto.lines[0].quantity, 2);
    assert_eq!(dto.lines[0].unit_price.amount(), 500);
}

/// UT-ORD-014
#[test]
fn infrastructure_mapper_roundtrip_and_validation() {
    let order = sample_order();
    let encoded = encode_order_record(&order);
    assert!(!encoded.contains("events="));
    let decoded = unwrap_ok(decode_order_record(&encoded));
    assert_eq!(decoded.id(), order.id());
    assert_eq!(decoded.version(), 0);
    assert_eq!(decoded.status(), OrderStatus::Draft);
    assert_eq!(decoded.lines().len(), 1);

    let legacy = encoded.replace("version=0\n", "");
    let decoded_legacy = unwrap_ok(decode_order_record(&legacy));
    assert_eq!(decoded_legacy.version(), 0);

    let with_events = format!("{}\nevents=OrderConfirmedEvent:ORD-100:600:JPY", encoded);
    assert!(matches!(
        decode_order_record(&with_events),
        DomainResult::Ok(_)
    ));

    assert_eq!(
        unwrap_err(decode_order_record("customerId=c\nstatus=Draft\nlines=")).code,
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        unwrap_err(decode_order_record("id=1\nstatus=Draft\nlines=")).code,
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        unwrap_err(decode_order_record("id=1\ncustomerId=c\nlines=")).code,
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        unwrap_err(decode_order_record("id=1\ncustomerId=c\nstatus=Draft")).code,
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        unwrap_err(decode_order_record(
            "id=\ncustomerId=c\nstatus=Draft\nlines=P1:1:10:JPY"
        ))
        .code,
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        unwrap_err(decode_order_record(
            "id=1\ncustomerId=\nstatus=Draft\nlines=P1:1:10:JPY"
        ))
        .code,
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        unwrap_err(decode_order_record(
            "id=1\ncustomerId=c\nstatus=Bad\nlines=P1:1:10:JPY"
        ))
        .code,
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        unwrap_err(decode_order_record(
            "id=1\ncustomerId=c\nstatus=Draft\nversion=x\nlines=P1:1:10:JPY"
        ))
        .code,
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        unwrap_err(decode_order_record(
            "id=1\ncustomerId=c\nstatus=Draft\nversion=-1\nlines=P1:1:10:JPY"
        ))
        .code,
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        unwrap_err(decode_order_record(
            "id=1\ncustomerId=c\nstatus=Draft\nlines=bad"
        ))
        .code,
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        unwrap_err(decode_order_record(
            "id=1\ncustomerId=c\nstatus=Draft\nlines=:1:10:JPY"
        ))
        .code,
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        unwrap_err(decode_order_record(
            "id=1\ncustomerId=c\nstatus=Draft\nlines=P1:x:10:JPY"
        ))
        .code,
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        unwrap_err(decode_order_record(
            "id=1\ncustomerId=c\nstatus=Draft\nlines=P1:0:10:JPY"
        ))
        .code,
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        unwrap_err(decode_order_record(
            "id=1\ncustomerId=c\nstatus=Draft\nlines=P1:1:x:JPY"
        ))
        .code,
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        unwrap_err(decode_order_record(
            "id=1\ncustomerId=c\nstatus=Draft\nlines=P1:1:10:EUR"
        ))
        .code,
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        unwrap_err(decode_order_record(
            "id=1\ncustomerId=c\nstatus=Draft\nlines=P1:1:-1:JPY"
        ))
        .code,
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        unwrap_err(decode_order_record("id=1\ncustomerId=c\nstatus=Draft\nlines=")).code,
        "REPOSITORY_ERROR"
    );
}

/// UT-ORD-015 UT-ORD-016 UT-ORD-066 UT-ORD-067 UT-ORD-068
#[test]
fn infrastructure_repository_version_and_failures() {
    let order = sample_order();
    let kv = MockKv::new();
    let repo = DriverOrderRepository::new(kv.clone());
    assert!(matches!(repo.save(&order), DomainResult::Ok(())));
    let found = unwrap_ok(repo.find_by_id(order.id()));
    assert_eq!(found.version(), 1);
    let stored = kv
        .data
        .lock()
        .unwrap()
        .get("ORD-100")
        .cloned()
        .unwrap();
    assert_eq!(unwrap_ok(decode_order_record(&stored)).version(), 1);
    assert_eq!(
        unwrap_err(repo.find_by_id(&order_id("NONE"))).code,
        "ORDER_NOT_FOUND"
    );

    let broken_repo = DriverOrderRepository::new(MockKv::with_errors(true, true));
    assert_eq!(
        unwrap_err(broken_repo.save(&order)).code,
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        unwrap_err(broken_repo.find_by_id(order.id())).code,
        "REPOSITORY_ERROR"
    );

    let corrupt_kv = MockKv::new();
    corrupt_kv
        .data
        .lock()
        .unwrap()
        .insert("ORD-100".to_string(), "{bad-json".to_string());
    let corrupt_repo = DriverOrderRepository::new(corrupt_kv);
    assert_eq!(
        unwrap_err(corrupt_repo.save(&order)).code,
        "REPOSITORY_ERROR"
    );
    assert_eq!(
        unwrap_err(corrupt_repo.find_by_id(order.id())).code,
        "REPOSITORY_ERROR"
    );

    let stale_kv = MockKv::new();
    let stale_repo = DriverOrderRepository::new(stale_kv);
    assert!(matches!(stale_repo.save(&order), DomainResult::Ok(())));
    let stale = unwrap_ok(Order::reconstitute(
        order.id().clone(),
        order.customer_id().clone(),
        order.lines().to_vec(),
        OrderStatus::Draft,
        0,
    ));
    assert_eq!(unwrap_err(stale_repo.save(&stale)).code, "CONFLICT");

    let legacy_kv = MockKv::new();
    let legacy_record = encode_order_record(&order).replace("version=0\n", "");
    legacy_kv
        .data
        .lock()
        .unwrap()
        .insert("ORD-100".to_string(), legacy_record);
    let legacy_repo = DriverOrderRepository::new(legacy_kv.clone());
    assert!(matches!(legacy_repo.save(&order), DomainResult::Ok(())));
    let legacy_stored = legacy_kv
        .data
        .lock()
        .unwrap()
        .get("ORD-100")
        .cloned()
        .unwrap();
    assert_eq!(unwrap_ok(decode_order_record(&legacy_stored)).version(), 1);

    let put_fail_kv = MockKv::with_errors(true, false);
    let put_fail_repo = DriverOrderRepository::new(put_fail_kv);
    assert_eq!(
        unwrap_err(put_fail_repo.save(&order)).code,
        "REPOSITORY_ERROR"
    );
}

/// UT-ORD-017 UT-ORD-018 UT-ORD-061
#[test]
fn infrastructure_inventory_gateway() {
    let oid = order_id("ORD-100");
    let items = vec![ReserveStockItem {
        product_id: "PROD-1".to_string(),
        quantity: 3,
    }];
    assert_eq!(extract_http_status("HTTP/1.1 200 OK\r\n\r\n"), 200);
    assert_eq!(extract_http_status("bad"), 500);

    let ok = InventoryGateway::new(
        MockHttp {
            response: Ok("HTTP/1.1 200 OK".into()),
        },
        "http://inv/reserve",
    );
    assert!(matches!(
        ok.reserve_stock(&oid, &items),
        DomainResult::Ok(())
    ));
    assert!(matches!(
        ok.release_stock(&oid, &items),
        DomainResult::Ok(())
    ));

    let short = InventoryGateway::new(
        MockHttp {
            response: Ok("HTTP/1.1 409 Conflict".into()),
        },
        "http://inv/reserve",
    );
    assert_eq!(
        unwrap_err(short.reserve_stock(&oid, &items)).code,
        "INSUFFICIENT_STOCK"
    );

    let server_error = InventoryGateway::new(
        MockHttp {
            response: Ok("HTTP/1.1 500 Err".into()),
        },
        "http://inv/reserve",
    );
    assert_eq!(
        unwrap_err(server_error.reserve_stock(&oid, &items)).code,
        "EXTERNAL_TIMEOUT"
    );
    assert_eq!(
        unwrap_err(server_error.release_stock(&oid, &items)).code,
        "EXTERNAL_TIMEOUT"
    );

    let timeout = InventoryGateway::new(
        MockHttp {
            response: Err("timeout".into()),
        },
        "http://inv/reserve",
    );
    assert_eq!(
        unwrap_err(timeout.reserve_stock(&oid, &items)).code,
        "EXTERNAL_TIMEOUT"
    );
    assert_eq!(
        unwrap_err(timeout.release_stock(&oid, &items)).code,
        "EXTERNAL_TIMEOUT"
    );

    let explicit = InventoryGateway::new_with_urls(
        MockHttp {
            response: Ok("HTTP/1.1 200 OK".into()),
        },
        "http://inv/reserve",
        "http://inv/release",
    );
    assert!(matches!(
        explicit.release_stock(&oid, &items),
        DomainResult::Ok(())
    ));
}

/// UT-ORD-019 UT-ORD-020 UT-ORD-062
#[test]
fn infrastructure_payment_gateway() {
    let oid = order_id("ORD-100");
    let amount = money(600, Currency::JPY);

    let ok = PaymentGateway::new(
        MockHttp {
            response: Ok("HTTP/1.1 200 OK".into()),
        },
        "http://pay/charge",
    );
    assert!(matches!(ok.charge(&oid, amount), DomainResult::Ok(())));
    assert!(matches!(ok.refund(&oid, amount), DomainResult::Ok(())));

    let declined = PaymentGateway::new(
        MockHttp {
            response: Ok("HTTP/1.1 402 Payment Required".into()),
        },
        "http://pay/charge",
    );
    assert_eq!(
        unwrap_err(declined.charge(&oid, amount)).code,
        "PAYMENT_DECLINED"
    );

    let server_error = PaymentGateway::new(
        MockHttp {
            response: Ok("HTTP/1.1 503 Unavailable".into()),
        },
        "http://pay/charge",
    );
    assert_eq!(
        unwrap_err(server_error.charge(&oid, amount)).code,
        "EXTERNAL_TIMEOUT"
    );
    assert_eq!(
        unwrap_err(server_error.refund(&oid, amount)).code,
        "EXTERNAL_TIMEOUT"
    );

    let timeout = PaymentGateway::new(
        MockHttp {
            response: Err("timeout".into()),
        },
        "http://pay/charge",
    );
    assert_eq!(
        unwrap_err(timeout.charge(&oid, amount)).code,
        "EXTERNAL_TIMEOUT"
    );
    assert_eq!(
        unwrap_err(timeout.refund(&oid, amount)).code,
        "EXTERNAL_TIMEOUT"
    );

    let explicit = PaymentGateway::new_with_urls(
        MockHttp {
            response: Ok("HTTP/1.1 200 OK".into()),
        },
        "http://pay/charge",
        "http://pay/refund",
    );
    assert!(matches!(
        explicit.refund(&oid, amount),
        DomainResult::Ok(())
    ));
}

/// UT-ORD-065
#[test]
fn infrastructure_logging_event_publisher() {
    let mut confirmed = unwrap_ok(sample_order().confirm());
    let events = confirmed.pull_events();
    let publisher = LoggingEventPublisher::new();
    assert!(matches!(publisher.publish(&events), DomainResult::Ok(())));
    assert!(matches!(publisher.publish(&[]), DomainResult::Ok(())));
    let line = format_domain_event(&events[0]);
    assert!(line.contains("DOMAIN_EVENT"));
    assert!(line.contains("OrderConfirmedEvent"));
}

fn send_raw_http(addr: std::net::SocketAddr, request: &str) -> String {
    let mut stream = TcpStream::connect(addr).unwrap();
    stream.write_all(request.as_bytes()).unwrap();
    let mut out = String::new();
    stream.read_to_string(&mut out).unwrap();
    out
}

fn run_browser(json_actions: String) {
    let out = Command::new("node")
        .args(["scripts/browser_driver.mjs", &json_actions])
        .output()
        .unwrap();
    assert!(
        out.status.success(),
        "stdout: {}\nstderr: {}",
        String::from_utf8_lossy(&out.stdout),
        String::from_utf8_lossy(&out.stderr)
    );
}

/// UT-ORD-027 UT-ORD-028 UT-ORD-029 UT-ORD-030
#[test]
fn presentation_browser_all_branches() {
    let draft = web_dto("ORD-WEB-1", OrderStatus::Draft, 0, true, true);
    let confirmed = web_dto("ORD-WEB-1", OrderStatus::Confirmed, 1, false, true);
    let cancelled = web_dto("ORD-WEB-1", OrderStatus::Cancelled, 2, false, false);

    let place_res = Arc::new(Mutex::new(DomainResult::Err(OrderError::Domain(
        DomainError::new("EMPTY_ORDER_LINES", "invalid lines"),
    ))));
    let confirm_res = Arc::new(Mutex::new(DomainResult::Ok(confirmed.clone())));
    let cancel_res = Arc::new(Mutex::new(DomainResult::Ok(cancelled.clone())));
    let get_res = Arc::new(Mutex::new(DomainResult::Ok(draft.clone())));

    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let addr = listener.local_addr().unwrap();
    let stop = Arc::new(AtomicBool::new(false));
    let stop_srv = stop.clone();
    let use_cases = MockWebUseCases {
        place_res: place_res.clone(),
        confirm_res: confirm_res.clone(),
        cancel_res: cancel_res.clone(),
        get_res: get_res.clone(),
        last_place: Arc::new(Mutex::new(None)),
    };

    let handle = thread::spawn(move || {
        for stream in listener.incoming().flatten() {
            if stop_srv.load(Ordering::SeqCst) {
                break;
            }
            serve_single_connection(stream, &use_cases, &EN_MESSAGES);
        }
    });

    let base = format!("http://{}", addr);

    run_browser(format!(
        r#"[{{"type":"goto","url":"{}/"}},{{"type":"fill","selector":"input[name='orderId']","value":"ORD-WEB-1"}},{{"type":"fill","selector":"input[name='customerId']","value":"CUST-9"}},{{"type":"fill","selector":"input[name='productId']","value":"BOOK-A"}},{{"type":"click","selector":"[data-testid='place-order-btn']"}},{{"type":"assertText","selector":"[data-testid='error-banner']","expected":"EMPTY_ORDER_LINES: Order must contain at least one line"}}]"#,
        base
    ));

    *place_res.lock().unwrap() = DomainResult::Ok(draft.clone());
    run_browser(format!(
        r#"[{{"type":"goto","url":"{}/"}},{{"type":"fill","selector":"input[name='orderId']","value":"ORD-WEB-1"}},{{"type":"fill","selector":"input[name='customerId']","value":"CUST-9"}},{{"type":"fill","selector":"input[name='productId']","value":"BOOK-A"}},{{"type":"click","selector":"[data-testid='place-order-btn']"}},{{"type":"assertText","selector":"[data-testid='order-status']","expected":"Draft"}},{{"type":"assertText","selector":"[data-testid='order-total']","expected":"2400 JPY"}},{{"type":"assertDisabled","selector":"[data-testid='confirm-btn']","expected":false}}]"#,
        base
    ));

    *confirm_res.lock().unwrap() = DomainResult::Err(OrderError::Infrastructure(
        InfrastructureError::new("INSUFFICIENT_STOCK", "out of stock"),
    ));
    run_browser(format!(
        r#"[{{"type":"goto","url":"{}/orders/ORD-WEB-1"}},{{"type":"click","selector":"[data-testid='confirm-btn']"}},{{"type":"assertText","selector":"[data-testid='error-banner']","expected":"INSUFFICIENT_STOCK: Insufficient stock"}}]"#,
        base
    ));

    *confirm_res.lock().unwrap() = DomainResult::Ok(confirmed.clone());
    run_browser(format!(
        r#"[{{"type":"goto","url":"{}/orders/ORD-WEB-1"}},{{"type":"click","selector":"[data-testid='confirm-btn']"}},{{"type":"assertText","selector":"[data-testid='order-status']","expected":"Confirmed"}},{{"type":"assertDisabled","selector":"[data-testid='confirm-btn']","expected":true}}]"#,
        base
    ));

    *cancel_res.lock().unwrap() = DomainResult::Err(OrderError::Infrastructure(
        InfrastructureError::new("REPOSITORY_ERROR", "db busy"),
    ));
    run_browser(format!(
        r#"[{{"type":"goto","url":"{}/orders/ORD-WEB-1"}},{{"type":"click","selector":"[data-testid='cancel-btn']"}},{{"type":"assertText","selector":"[data-testid='error-banner']","expected":"REPOSITORY_ERROR: Failed to access order storage"}}]"#,
        base
    ));

    *cancel_res.lock().unwrap() = DomainResult::Ok(cancelled.clone());
    run_browser(format!(
        r#"[{{"type":"goto","url":"{}/orders/ORD-WEB-1"}},{{"type":"click","selector":"[data-testid='cancel-btn']"}},{{"type":"assertText","selector":"[data-testid='order-status']","expected":"Cancelled"}},{{"type":"assertDisabled","selector":"[data-testid='confirm-btn']","expected":true}},{{"type":"assertDisabled","selector":"[data-testid='cancel-btn']","expected":true}}]"#,
        base
    ));

    *get_res.lock().unwrap() = DomainResult::Ok(draft.clone());
    run_browser(format!(
        r#"[{{"type":"goto","url":"{}/orders/ORD-WEB-1"}},{{"type":"assertText","selector":"[data-testid='customer-id']","expected":"CUST-9"}}]"#,
        base
    ));

    *get_res.lock().unwrap() = DomainResult::Err(OrderError::Infrastructure(
        InfrastructureError::new("ORDER_NOT_FOUND", "missing"),
    ));
    run_browser(format!(
        r#"[{{"type":"goto","url":"{}/orders/UNKNOWN"}},{{"type":"assertText","selector":"[data-testid='error-banner']","expected":"ORDER_NOT_FOUND: Order not found"}},{{"type":"goto","url":"{}/not-exist"}},{{"type":"assertText","selector":"[data-testid='not-found']","expected":"Page Not Found"}}]"#,
        base, base
    ));

    *get_res.lock().unwrap() = DomainResult::Err(OrderError::Domain(DomainError::new(
        "UNKNOWN_CODE",
        "raw fallback",
    )));
    run_browser(format!(
        r#"[{{"type":"goto","url":"{}/orders/ORD-WEB-1"}},{{"type":"assertText","selector":"[data-testid='error-banner']","expected":"UNKNOWN_CODE: raw fallback"}}]"#,
        base
    ));

    *confirm_res.lock().unwrap() = DomainResult::Err(OrderError::Infrastructure(
        InfrastructureError::new("ORDER_NOT_FOUND", "missing"),
    ));
    assert!(send_raw_http(
        addr,
        "POST /orders/UNKNOWN/confirm HTTP/1.1\r\nContent-Length: 0\r\n\r\n"
    )
    .starts_with("HTTP/1.1 404"));
    *cancel_res.lock().unwrap() = DomainResult::Err(OrderError::Infrastructure(
        InfrastructureError::new("ORDER_NOT_FOUND", "missing"),
    ));
    assert!(send_raw_http(
        addr,
        "POST /orders/UNKNOWN/cancel HTTP/1.1\r\nContent-Length: 0\r\n\r\n"
    )
    .starts_with("HTTP/1.1 404"));
    assert!(
        send_raw_http(addr, "PUT / HTTP/1.1\r\nContent-Length: 0\r\n\r\n")
            .starts_with("HTTP/1.1 404")
    );

    stop.store(true, Ordering::SeqCst);
    let _ = TcpStream::connect(addr);
    handle.join().unwrap();
}

fn run_localized_browser(messages: &'static OrderMessages, actions_template: &str) {
    let draft = web_dto("ORD-WEB-1", OrderStatus::Draft, 0, true, true);
    let use_cases = MockWebUseCases {
        place_res: Arc::new(Mutex::new(DomainResult::Err(OrderError::Domain(
            DomainError::new("EMPTY_ORDER_LINES", "invalid lines"),
        )))),
        confirm_res: Arc::new(Mutex::new(DomainResult::Err(OrderError::Domain(
            DomainError::new("INVALID_ORDER_STATE", "bad state"),
        )))),
        cancel_res: Arc::new(Mutex::new(DomainResult::Err(OrderError::Domain(
            DomainError::new("INVALID_ORDER_STATE", "bad state"),
        )))),
        get_res: Arc::new(Mutex::new(DomainResult::Ok(draft))),
        last_place: Arc::new(Mutex::new(None)),
    };

    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let addr = listener.local_addr().unwrap();
    let stop = Arc::new(AtomicBool::new(false));
    let stop_srv = stop.clone();
    let handle = thread::spawn(move || {
        for stream in listener.incoming().flatten() {
            if stop_srv.load(Ordering::SeqCst) {
                break;
            }
            serve_single_connection(stream, &use_cases, messages);
        }
    });

    let base = format!("http://{}", addr);
    let actions_json = actions_template.replace("{base}", &base);
    run_browser(actions_json);

    stop.store(true, Ordering::SeqCst);
    let _ = TcpStream::connect(addr);
    handle.join().unwrap();
}

/// UT-ORD-031
#[test]
fn presentation_renders_ja_and_en_catalogs() {
    run_localized_browser(
        &JA_MESSAGES,
        r#"[{"type":"goto","url":"{base}/"},{"type":"assertAttr","selector":"html","attr":"lang","expected":"ja"},{"type":"assertText","selector":"h1","expected":"注文作成"},{"type":"assertText","selector":"[data-testid='place-order-btn']","expected":"注文を確定する"},{"type":"goto","url":"{base}/orders/ORD-WEB-1"},{"type":"assertAttr","selector":"html","attr":"lang","expected":"ja"},{"type":"assertText","selector":"h1","expected":"注文 ORD-WEB-1"},{"type":"assertText","selector":"[data-testid='confirm-btn']","expected":"注文承認"},{"type":"goto","url":"{base}/not-exist"},{"type":"assertText","selector":"[data-testid='not-found']","expected":"ページが見つかりません"}]"#,
    );

    run_localized_browser(
        &EN_MESSAGES,
        r#"[{"type":"goto","url":"{base}/"},{"type":"assertAttr","selector":"html","attr":"lang","expected":"en"},{"type":"assertText","selector":"h1","expected":"Place Order"},{"type":"goto","url":"{base}/orders/ORD-WEB-1"},{"type":"assertAttr","selector":"html","attr":"lang","expected":"en"},{"type":"assertText","selector":"h1","expected":"Order ORD-WEB-1"},{"type":"goto","url":"{base}/not-exist"},{"type":"assertText","selector":"[data-testid='not-found']","expected":"Page Not Found"}]"#,
    );
}

/// UT-ORD-051
#[test]
fn presentation_form_supports_multiple_lines() {
    let dto = OrderSummaryDto {
        order_id: "ORD-WEB-2".to_string(),
        customer_id: "CUST-9".to_string(),
        status: OrderStatus::Draft,
        version: 0,
        total: money(4000, Currency::JPY),
        can_confirm: true,
        can_cancel: true,
        lines: vec![
            OrderLineDto {
                product_id: "BOOK-A".to_string(),
                quantity: 1,
                unit_price: money(1000, Currency::JPY),
            },
            OrderLineDto {
                product_id: "BOOK-B".to_string(),
                quantity: 2,
                unit_price: money(1500, Currency::JPY),
            },
        ],
    };
    let last_place = Arc::new(Mutex::new(None));
    let use_cases = MockWebUseCases {
        place_res: Arc::new(Mutex::new(DomainResult::Ok(dto.clone()))),
        confirm_res: Arc::new(Mutex::new(DomainResult::Ok(dto.clone()))),
        cancel_res: Arc::new(Mutex::new(DomainResult::Ok(dto.clone()))),
        get_res: Arc::new(Mutex::new(DomainResult::Ok(dto.clone()))),
        last_place: last_place.clone(),
    };

    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let addr = listener.local_addr().unwrap();
    let stop = Arc::new(AtomicBool::new(false));
    let stop_srv = stop.clone();
    let handle = thread::spawn(move || {
        for stream in listener.incoming().flatten() {
            if stop_srv.load(Ordering::SeqCst) {
                break;
            }
            serve_single_connection(stream, &use_cases, &EN_MESSAGES);
        }
    });

    let base = format!("http://{}", addr);
    run_browser(format!(
        r##"[{{"type":"goto","url":"{}/"}},{{"type":"fill","selector":"input[name='orderId']","value":"ORD-WEB-2"}},{{"type":"fill","selector":"input[name='customerId']","value":"CUST-9"}},{{"type":"fill","selector":"#order-lines .order-line:nth-child(1) input[name='productId']","value":"BOOK-A"}},{{"type":"clickNowait","selector":"[data-testid='add-line-btn']"}},{{"type":"fill","selector":"#order-lines .order-line:nth-child(2) input[name='productId']","value":"BOOK-B"}},{{"type":"fill","selector":"#order-lines .order-line:nth-child(2) input[name='quantity']","value":"2"}},{{"type":"fill","selector":"#order-lines .order-line:nth-child(2) input[name='unitAmount']","value":"1500"}},{{"type":"click","selector":"[data-testid='place-order-btn']"}},{{"type":"assertContains","selector":"[data-testid='order-lines']","expected":"BOOK-A"}},{{"type":"assertContains","selector":"[data-testid='order-lines']","expected":"BOOK-B"}}]"##,
        base
    ));

    let recorded = last_place.lock().unwrap().clone().unwrap();
    assert_eq!(recorded.lines.len(), 2);
    assert_eq!(recorded.lines[0].product_id, "BOOK-A");
    assert_eq!(recorded.lines[1].product_id, "BOOK-B");
    assert_eq!(recorded.lines[1].quantity, 2);
    assert_eq!(recorded.lines[1].unit_amount, 1500);
    assert_eq!(recorded.lines[1].currency, "JPY");

    stop.store(true, Ordering::SeqCst);
    let _ = TcpStream::connect(addr);
    handle.join().unwrap();
}

/// UT-ORD-069
#[test]
fn presentation_rejects_missing_or_non_numeric_input() {
    let use_cases = OrderApplicationService::new(
        InMemoryRepo::new(),
        StubInv::ok(),
        StubPay::ok(),
        RecordingPublisher::new(false),
    );

    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let addr = listener.local_addr().unwrap();
    let stop = Arc::new(AtomicBool::new(false));
    let stop_srv = stop.clone();
    let handle = thread::spawn(move || {
        for stream in listener.incoming().flatten() {
            if stop_srv.load(Ordering::SeqCst) {
                break;
            }
            serve_single_connection(stream, &use_cases, &EN_MESSAGES);
        }
    });

    let post = |body: &str| {
        send_raw_http(
            addr,
            &format!(
                "POST /orders HTTP/1.1\r\nContent-Type: application/x-www-form-urlencoded\r\nContent-Length: {}\r\n\r\n{}",
                body.len(),
                body
            ),
        )
    };

    let missing_quantity = post("orderId=O&customerId=C&productId=BOOK-A");
    assert!(missing_quantity.starts_with("HTTP/1.1 422"));
    assert!(missing_quantity.contains("INVALID_QUANTITY"));

    let missing_product = post("orderId=O&customerId=C&quantity=1&unitAmount=100&currency=JPY");
    assert!(missing_product.starts_with("HTTP/1.1 422"));
    assert!(missing_product.contains("INVALID_PRODUCT_ID"));

    let empty_form = post("orderId=O&customerId=C");
    assert!(empty_form.starts_with("HTTP/1.1 422"));
    assert!(empty_form.contains("EMPTY_ORDER_LINES"));

    let non_numeric_quantity =
        post("orderId=O&customerId=C&productId=P&quantity=abc&unitAmount=100&currency=JPY");
    assert!(non_numeric_quantity.starts_with("HTTP/1.1 422"));
    assert!(non_numeric_quantity.contains("INVALID_QUANTITY"));

    let non_numeric_amount =
        post("orderId=O&customerId=C&productId=P&quantity=1&unitAmount=abc&currency=JPY");
    assert!(non_numeric_amount.starts_with("HTTP/1.1 422"));
    assert!(non_numeric_amount.contains("INVALID_MONEY_AMOUNT"));

    let missing_currency = post("orderId=O&customerId=C&productId=P&quantity=1&unitAmount=100");
    assert!(missing_currency.starts_with("HTTP/1.1 422"));
    assert!(missing_currency.contains("CURRENCY_MISMATCH"));

    let unsupported_currency =
        post("orderId=O&customerId=C&productId=P&quantity=1&unitAmount=100&currency=EUR");
    assert!(unsupported_currency.starts_with("HTTP/1.1 422"));
    assert!(unsupported_currency.contains("CURRENCY_MISMATCH"));

    let valid = post("orderId=ORD-INPUT&customerId=CUST-INPUT&productId=P1&quantity=1&unitAmount=100&currency=JPY&productId=P2&quantity=2&unitAmount=200&currency=JPY");
    assert!(valid.starts_with("HTTP/1.1 200"));
    assert!(valid.contains("Draft"));
    assert!(valid.contains("500 JPY"));

    let unknown = send_raw_http(
        addr,
        "GET /orders/UNKNOWN HTTP/1.1\r\nContent-Length: 0\r\n\r\n",
    );
    assert!(unknown.starts_with("HTTP/1.1 404"));

    stop.store(true, Ordering::SeqCst);
    let _ = TcpStream::connect(addr);
    handle.join().unwrap();
}

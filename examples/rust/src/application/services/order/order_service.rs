use crate::application::dtos::order::order_dto::{
    OrderLineDto, OrderSummaryDto, PlaceOrderCommand,
};
use crate::application::ports::events::domain_event_publisher::DomainEventPublisher;
use crate::application::ports::inventory::inventory_port::{InventoryPort, ReserveStockItem};
use crate::application::ports::payment::payment_port::PaymentPort;
use crate::domain::entities::order::order::{Order, OrderLine, OrderStatus};
use crate::domain::repositories::order::order_repository::OrderRepository;
use crate::domain::shared::errors::OrderError;
use crate::domain::shared::result::DomainResult;
use crate::domain::value_objects::order::quantity::Quantity;
use crate::domain::value_objects::shared::identifiers::{CustomerId, OrderId, ProductId};
use crate::domain::value_objects::shared::money::{Currency, Money};

macro_rules! try_domain {
    ($expr:expr) => {
        match $expr {
            DomainResult::Ok(value) => value,
            DomainResult::Err(error) => return DomainResult::Err(OrderError::Domain(error)),
        }
    };
}

macro_rules! try_infra {
    ($expr:expr) => {
        match $expr {
            DomainResult::Ok(value) => value,
            DomainResult::Err(error) => {
                return DomainResult::Err(OrderError::Infrastructure(error))
            }
        }
    };
}

pub trait OrderUseCases {
    fn place_order(&self, cmd: PlaceOrderCommand) -> DomainResult<OrderSummaryDto, OrderError>;
    fn confirm_order(&self, order_id: &str) -> DomainResult<OrderSummaryDto, OrderError>;
    fn cancel_order(&self, order_id: &str) -> DomainResult<OrderSummaryDto, OrderError>;
    fn get_order(&self, order_id: &str) -> DomainResult<OrderSummaryDto, OrderError>;
}

pub struct OrderApplicationService<
    R: OrderRepository,
    I: InventoryPort,
    P: PaymentPort,
    E: DomainEventPublisher,
> {
    orders: R,
    inventory: I,
    payment: P,
    events: E,
}

impl<R: OrderRepository, I: InventoryPort, P: PaymentPort, E: DomainEventPublisher>
    OrderApplicationService<R, I, P, E>
{
    pub fn new(orders: R, inventory: I, payment: P, events: E) -> Self {
        Self {
            orders,
            inventory,
            payment,
            events,
        }
    }
}

fn to_dto(order: &Order) -> DomainResult<OrderSummaryDto, OrderError> {
    let total = match order.total_amount() {
        DomainResult::Ok(value) => value,
        DomainResult::Err(error) => return DomainResult::Err(OrderError::Domain(error)),
    };
    DomainResult::Ok(OrderSummaryDto {
        order_id: order.id().value().to_string(),
        customer_id: order.customer_id().value().to_string(),
        status: order.status(),
        version: order.version(),
        total,
        can_confirm: order.can_confirm(),
        can_cancel: order.can_cancel(),
        lines: order
            .lines()
            .iter()
            .map(|line| OrderLineDto {
                product_id: line.product_id().value().to_string(),
                quantity: line.quantity().value(),
                unit_price: line.unit_price(),
            })
            .collect(),
    })
}

fn to_reserve_items(lines: &[OrderLine]) -> Vec<ReserveStockItem> {
    lines
        .iter()
        .map(|line| ReserveStockItem {
            product_id: line.product_id().value().to_string(),
            quantity: line.quantity().value(),
        })
        .collect()
}

impl<R: OrderRepository, I: InventoryPort, P: PaymentPort, E: DomainEventPublisher> OrderUseCases
    for OrderApplicationService<R, I, P, E>
{
    // @implements REQ-ORD-001
    fn place_order(&self, cmd: PlaceOrderCommand) -> DomainResult<OrderSummaryDto, OrderError> {
        let order_id = try_domain!(OrderId::new(&cmd.order_id));
        let customer_id = try_domain!(CustomerId::new(&cmd.customer_id));
        let mut built_lines = Vec::with_capacity(cmd.lines.len());
        for item in cmd.lines {
            let product_id = try_domain!(ProductId::new(&item.product_id));
            let quantity = try_domain!(Quantity::new(item.quantity));
            let currency = try_domain!(Currency::from_str(&item.currency));
            let unit_price = try_domain!(Money::new(item.unit_amount, currency));
            built_lines.push(OrderLine::new(product_id, quantity, unit_price));
        }

        let mut order = try_domain!(Order::create(order_id, customer_id, built_lines));
        try_infra!(self.orders.save(&order));
        let events = order.pull_events();
        try_infra!(self.events.publish(&events));
        to_dto(&order)
    }

    // @implements REQ-ORD-002
    fn confirm_order(&self, raw_order_id: &str) -> DomainResult<OrderSummaryDto, OrderError> {
        let order_id = try_domain!(OrderId::new(raw_order_id));
        let found = try_infra!(self.orders.find_by_id(&order_id));
        let mut confirmed = try_domain!(found.confirm());
        let total = try_domain!(confirmed.total_amount());
        let items = to_reserve_items(confirmed.lines());

        try_infra!(self.inventory.reserve_stock(confirmed.id(), &items));

        if let DomainResult::Err(error) = self.payment.charge(confirmed.id(), total) {
            return match self.inventory.release_stock(confirmed.id(), &items) {
                DomainResult::Ok(()) => DomainResult::Err(OrderError::Infrastructure(error)),
                DomainResult::Err(release_error) => {
                    DomainResult::Err(OrderError::Infrastructure(release_error))
                }
            };
        }

        if let DomainResult::Err(error) = self.orders.save(&confirmed) {
            return match self.payment.refund(confirmed.id(), total) {
                DomainResult::Ok(()) => DomainResult::Err(OrderError::Infrastructure(error)),
                DomainResult::Err(refund_error) => {
                    DomainResult::Err(OrderError::Infrastructure(refund_error))
                }
            };
        }

        let events = confirmed.pull_events();
        try_infra!(self.events.publish(&events));
        to_dto(&confirmed)
    }

    // @implements REQ-ORD-003
    fn cancel_order(&self, raw_order_id: &str) -> DomainResult<OrderSummaryDto, OrderError> {
        let order_id = try_domain!(OrderId::new(raw_order_id));
        let found = try_infra!(self.orders.find_by_id(&order_id));
        let mut cancelled = try_domain!(found.cancel());

        if found.status() == OrderStatus::Confirmed {
            let total = try_domain!(found.total_amount());
            let items = to_reserve_items(found.lines());
            try_infra!(self.inventory.release_stock(found.id(), &items));
            try_infra!(self.payment.refund(found.id(), total));
        }

        try_infra!(self.orders.save(&cancelled));
        let events = cancelled.pull_events();
        try_infra!(self.events.publish(&events));
        to_dto(&cancelled)
    }

    // @implements REQ-ORD-004
    fn get_order(&self, raw_order_id: &str) -> DomainResult<OrderSummaryDto, OrderError> {
        let order_id = try_domain!(OrderId::new(raw_order_id));
        let found = try_infra!(self.orders.find_by_id(&order_id));
        to_dto(&found)
    }
}

use crate::domain::shared::errors::DomainError;
use crate::domain::shared::result::DomainResult;
use crate::domain::value_objects::order::quantity::Quantity;
use crate::domain::value_objects::shared::identifiers::{CustomerId, OrderId, ProductId};
use crate::domain::value_objects::shared::money::{add_money, multiply_money, Money};
use std::collections::HashSet;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum OrderStatus {
    Draft,
    Confirmed,
    Cancelled,
}

impl OrderStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            OrderStatus::Draft => "Draft",
            OrderStatus::Confirmed => "Confirmed",
            OrderStatus::Cancelled => "Cancelled",
        }
    }

    pub fn from_str(raw: &str) -> DomainResult<OrderStatus, DomainError> {
        match raw {
            "Draft" => DomainResult::Ok(OrderStatus::Draft),
            "Confirmed" => DomainResult::Ok(OrderStatus::Confirmed),
            "Cancelled" => DomainResult::Ok(OrderStatus::Cancelled),
            _ => DomainResult::Err(DomainError::new(
                "INVALID_ORDER_STATE",
                "Unknown order status",
            )),
        }
    }
}

/// Aggregate-internal Value Object. It has no identity of its own; the
/// aggregate enforces uniqueness of `ProductId` across its lines.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct OrderLine {
    product_id: ProductId,
    quantity: Quantity,
    unit_price: Money,
}

impl OrderLine {
    pub fn new(product_id: ProductId, quantity: Quantity, unit_price: Money) -> OrderLine {
        OrderLine {
            product_id,
            quantity,
            unit_price,
        }
    }

    pub fn product_id(&self) -> &ProductId {
        &self.product_id
    }

    pub fn quantity(&self) -> Quantity {
        self.quantity
    }

    pub fn unit_price(&self) -> Money {
        self.unit_price
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum DomainEvent {
    OrderConfirmedEvent {
        order_id: String,
        total_amount: Money,
    },
    OrderCancelledEvent {
        order_id: String,
        previous_status: OrderStatus,
    },
}

impl DomainEvent {
    pub fn event_type(&self) -> &'static str {
        match self {
            DomainEvent::OrderConfirmedEvent { .. } => "OrderConfirmedEvent",
            DomainEvent::OrderCancelledEvent { .. } => "OrderCancelledEvent",
        }
    }
}

#[derive(Debug, Clone)]
pub struct Order {
    id: OrderId,
    customer_id: CustomerId,
    lines: Vec<OrderLine>,
    status: OrderStatus,
    version: i64,
    events: Vec<DomainEvent>,
}

impl PartialEq for Order {
    fn eq(&self, other: &Self) -> bool {
        self.id == other.id
    }
}

impl Eq for Order {}

fn validate_lines(lines: &[OrderLine]) -> DomainResult<(), DomainError> {
    if lines.is_empty() {
        return DomainResult::Err(DomainError::new(
            "EMPTY_ORDER_LINES",
            "Order must contain at least 1 line",
        ));
    }
    if lines.len() > 5 {
        return DomainResult::Err(DomainError::new(
            "TOO_MANY_ORDER_LINES",
            "Order cannot exceed 5 lines",
        ));
    }
    let mut seen: HashSet<&str> = HashSet::new();
    let currency = lines[0].unit_price.currency();
    for line in lines {
        if !seen.insert(line.product_id.value()) {
            return DomainResult::Err(DomainError::new(
                "DUPLICATE_PRODUCT",
                &format!("Duplicate productId: {}", line.product_id.value()),
            ));
        }
        if line.unit_price.currency() != currency {
            return DomainResult::Err(DomainError::new(
                "CURRENCY_MISMATCH",
                "All order lines must share the same currency",
            ));
        }
    }
    DomainResult::Ok(())
}

impl Order {
    /// New-order factory. Always initializes `Draft`, `version = 0`, and no
    /// pending events, so a caller cannot create a post-transition aggregate.
    pub fn create(
        id: OrderId,
        customer_id: CustomerId,
        lines: Vec<OrderLine>,
    ) -> DomainResult<Order, DomainError> {
        match validate_lines(&lines) {
            DomainResult::Ok(()) => DomainResult::Ok(Order {
                id,
                customer_id,
                lines,
                status: OrderStatus::Draft,
                version: 0,
                events: Vec::new(),
            }),
            DomainResult::Err(error) => DomainResult::Err(error),
        }
    }

    /// Reconstitution factory for persisted aggregates. Accepts the persisted
    /// status and version, validates the invariants, and always starts with no
    /// pending events because events are not persisted.
    pub fn reconstitute(
        id: OrderId,
        customer_id: CustomerId,
        lines: Vec<OrderLine>,
        status: OrderStatus,
        version: i64,
    ) -> DomainResult<Order, DomainError> {
        if version < 0 {
            return DomainResult::Err(DomainError::new(
                "INVALID_ORDER_STATE",
                "Order version must be a non-negative integer",
            ));
        }
        match validate_lines(&lines) {
            DomainResult::Ok(()) => DomainResult::Ok(Order {
                id,
                customer_id,
                lines,
                status,
                version,
                events: Vec::new(),
            }),
            DomainResult::Err(error) => DomainResult::Err(error),
        }
    }

    pub fn id(&self) -> &OrderId {
        &self.id
    }

    pub fn customer_id(&self) -> &CustomerId {
        &self.customer_id
    }

    pub fn lines(&self) -> &[OrderLine] {
        &self.lines
    }

    pub fn status(&self) -> OrderStatus {
        self.status
    }

    pub fn version(&self) -> i64 {
        self.version
    }

    pub fn can_confirm(&self) -> bool {
        self.status == OrderStatus::Draft
    }

    pub fn can_cancel(&self) -> bool {
        self.status != OrderStatus::Cancelled
    }

    pub fn total_amount(&self) -> DomainResult<Money, DomainError> {
        if self.lines.is_empty() {
            return DomainResult::Err(DomainError::new(
                "EMPTY_ORDER_LINES",
                "Order must contain at least 1 line",
            ));
        }
        let mut total = Money::zero(self.lines[0].unit_price.currency());
        for line in &self.lines {
            let subtotal = match multiply_money(&line.unit_price, line.quantity.value()) {
                DomainResult::Ok(value) => value,
                DomainResult::Err(error) => return DomainResult::Err(error),
            };
            total = match add_money(&total, &subtotal) {
                DomainResult::Ok(value) => value,
                DomainResult::Err(error) => return DomainResult::Err(error),
            };
        }
        DomainResult::Ok(total)
    }

    pub fn confirm(&self) -> DomainResult<Order, DomainError> {
        if !self.can_confirm() {
            return DomainResult::Err(DomainError::new(
                "INVALID_ORDER_STATE",
                &format!("Cannot confirm order in {} status", self.status.as_str()),
            ));
        }
        let total = match self.total_amount() {
            DomainResult::Ok(value) => value,
            DomainResult::Err(error) => return DomainResult::Err(error),
        };
        let mut next_events = self.events.clone();
        next_events.push(DomainEvent::OrderConfirmedEvent {
            order_id: self.id.value().to_string(),
            total_amount: total,
        });
        DomainResult::Ok(Order {
            id: self.id.clone(),
            customer_id: self.customer_id.clone(),
            lines: self.lines.clone(),
            status: OrderStatus::Confirmed,
            version: self.version,
            events: next_events,
        })
    }

    pub fn cancel(&self) -> DomainResult<Order, DomainError> {
        if !self.can_cancel() {
            return DomainResult::Err(DomainError::new(
                "INVALID_ORDER_STATE",
                "Order is already cancelled",
            ));
        }
        let mut next_events = self.events.clone();
        next_events.push(DomainEvent::OrderCancelledEvent {
            order_id: self.id.value().to_string(),
            previous_status: self.status,
        });
        DomainResult::Ok(Order {
            id: self.id.clone(),
            customer_id: self.customer_id.clone(),
            lines: self.lines.clone(),
            status: OrderStatus::Cancelled,
            version: self.version,
            events: next_events,
        })
    }

    /// Pulls and clears all pending domain events.
    pub fn pull_events(&mut self) -> Vec<DomainEvent> {
        std::mem::take(&mut self.events)
    }

    /// Clears all pending domain events without returning them.
    pub fn clear_events(&mut self) {
        self.events.clear();
    }
}

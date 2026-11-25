use crate::application::ports::events::domain_event_publisher::DomainEventPublisher;
use crate::domain::entities::order::order::DomainEvent;
use crate::domain::shared::errors::InfrastructureError;
use crate::domain::shared::result::DomainResult;

pub fn format_domain_event(event: &DomainEvent) -> String {
    match event {
        DomainEvent::OrderConfirmedEvent {
            order_id,
            total_amount,
        } => format!(
            "DOMAIN_EVENT OrderConfirmedEvent orderId={} amount={} {}",
            order_id,
            total_amount.amount(),
            total_amount.currency().as_str()
        ),
        DomainEvent::OrderCancelledEvent {
            order_id,
            previous_status,
        } => format!(
            "DOMAIN_EVENT OrderCancelledEvent orderId={} previousStatus={}",
            order_id,
            previous_status.as_str()
        ),
    }
}

pub struct LoggingEventPublisher;

impl LoggingEventPublisher {
    pub fn new() -> Self {
        Self
    }
}

impl Default for LoggingEventPublisher {
    fn default() -> Self {
        Self::new()
    }
}

impl DomainEventPublisher for LoggingEventPublisher {
    fn publish(&self, events: &[DomainEvent]) -> DomainResult<(), InfrastructureError> {
        for event in events {
            println!("{}", format_domain_event(event));
        }
        DomainResult::Ok(())
    }
}

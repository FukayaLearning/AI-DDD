use crate::domain::entities::order::order::DomainEvent;
use crate::domain::shared::errors::InfrastructureError;
use crate::domain::shared::result::DomainResult;

pub trait DomainEventPublisher {
    fn publish(&self, events: &[DomainEvent]) -> DomainResult<(), InfrastructureError>;
}

use crate::domain::entities::order::order::Order;
use crate::domain::shared::errors::InfrastructureError;
use crate::domain::shared::result::DomainResult;
use crate::domain::value_objects::shared::identifiers::OrderId;

pub trait OrderRepository {
    fn save(&self, order: &Order) -> DomainResult<(), InfrastructureError>;
    fn find_by_id(&self, order_id: &OrderId) -> DomainResult<Order, InfrastructureError>;
}

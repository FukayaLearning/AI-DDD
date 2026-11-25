use crate::domain::shared::errors::InfrastructureError;
use crate::domain::shared::result::DomainResult;
use crate::domain::value_objects::shared::identifiers::OrderId;
use crate::domain::value_objects::shared::money::Money;

pub trait PaymentPort {
    fn charge(
        &self,
        order_id: &OrderId,
        amount: Money,
    ) -> DomainResult<(), InfrastructureError>;

    fn refund(
        &self,
        order_id: &OrderId,
        amount: Money,
    ) -> DomainResult<(), InfrastructureError>;
}

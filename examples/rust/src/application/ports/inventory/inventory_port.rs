use crate::domain::shared::errors::InfrastructureError;
use crate::domain::shared::result::DomainResult;
use crate::domain::value_objects::shared::identifiers::OrderId;

/// ACL transfer object for inventory. The port receives a DTO rather than the
/// aggregate's internal line collection.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ReserveStockItem {
    pub product_id: String,
    pub quantity: u32,
}

pub trait InventoryPort {
    fn reserve_stock(
        &self,
        order_id: &OrderId,
        items: &[ReserveStockItem],
    ) -> DomainResult<(), InfrastructureError>;

    fn release_stock(
        &self,
        order_id: &OrderId,
        items: &[ReserveStockItem],
    ) -> DomainResult<(), InfrastructureError>;
}

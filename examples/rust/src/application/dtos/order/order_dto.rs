use crate::domain::entities::order::order::OrderStatus;
use crate::domain::value_objects::shared::money::Money;

#[derive(Debug, Clone)]
pub struct PlaceOrderLineInput {
    pub product_id: String,
    pub quantity: i64,
    pub unit_amount: i64,
    pub currency: String,
}

#[derive(Debug, Clone)]
pub struct PlaceOrderCommand {
    pub order_id: String,
    pub customer_id: String,
    pub lines: Vec<PlaceOrderLineInput>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct OrderLineDto {
    pub product_id: String,
    pub quantity: u32,
    pub unit_price: Money,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct OrderSummaryDto {
    pub order_id: String,
    pub customer_id: String,
    pub status: OrderStatus,
    pub version: i64,
    pub total: Money,
    pub can_confirm: bool,
    pub can_cancel: bool,
    pub lines: Vec<OrderLineDto>,
}

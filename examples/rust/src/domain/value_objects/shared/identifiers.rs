use crate::domain::shared::errors::DomainError;
use crate::domain::shared::result::DomainResult;

#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub struct OrderId {
    value: String,
}

impl OrderId {
    pub fn new(raw: &str) -> DomainResult<OrderId, DomainError> {
        let trimmed = raw.trim();
        if trimmed.is_empty() {
            return DomainResult::Err(DomainError::new(
                "INVALID_ORDER_ID",
                "OrderId must not be empty",
            ));
        }
        DomainResult::Ok(OrderId {
            value: trimmed.to_string(),
        })
    }

    pub fn value(&self) -> &str {
        &self.value
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub struct CustomerId {
    value: String,
}

impl CustomerId {
    pub fn new(raw: &str) -> DomainResult<CustomerId, DomainError> {
        let trimmed = raw.trim();
        if trimmed.is_empty() {
            return DomainResult::Err(DomainError::new(
                "INVALID_CUSTOMER_ID",
                "CustomerId must not be empty",
            ));
        }
        DomainResult::Ok(CustomerId {
            value: trimmed.to_string(),
        })
    }

    pub fn value(&self) -> &str {
        &self.value
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub struct ProductId {
    value: String,
}

impl ProductId {
    pub fn new(raw: &str) -> DomainResult<ProductId, DomainError> {
        let trimmed = raw.trim();
        if trimmed.is_empty() {
            return DomainResult::Err(DomainError::new(
                "INVALID_PRODUCT_ID",
                "ProductId must not be empty",
            ));
        }
        DomainResult::Ok(ProductId {
            value: trimmed.to_string(),
        })
    }

    pub fn value(&self) -> &str {
        &self.value
    }
}

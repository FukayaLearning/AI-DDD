use crate::domain::shared::errors::DomainError;
use crate::domain::shared::result::DomainResult;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Quantity {
    value: u32,
}

impl Quantity {
    pub fn new(value: i64) -> DomainResult<Quantity, DomainError> {
        if value < 1 {
            return DomainResult::Err(DomainError::new(
                "INVALID_QUANTITY",
                "Quantity must be at least 1",
            ));
        }
        if value > 100 {
            return DomainResult::Err(DomainError::new(
                "INVALID_QUANTITY",
                "Quantity must be at most 100",
            ));
        }
        DomainResult::Ok(Quantity {
            value: value as u32,
        })
    }

    pub fn value(&self) -> u32 {
        self.value
    }
}

pub fn create_quantity(value: i64) -> DomainResult<Quantity, DomainError> {
    Quantity::new(value)
}

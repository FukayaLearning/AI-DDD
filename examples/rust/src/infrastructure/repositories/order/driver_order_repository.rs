use crate::domain::entities::order::order::Order;
use crate::domain::repositories::order::order_repository::OrderRepository;
use crate::domain::shared::errors::InfrastructureError;
use crate::domain::shared::result::DomainResult;
use crate::domain::value_objects::shared::identifiers::OrderId;
use crate::infrastructure::drivers::kv::kv_driver::KeyValueStorageDriver;
use crate::infrastructure::mappers::order::order_mapper::{
    decode_order_record, encode_order_record_with_version,
};
use std::io::ErrorKind;

pub struct DriverOrderRepository<D: KeyValueStorageDriver> {
    driver: D,
}

impl<D: KeyValueStorageDriver> DriverOrderRepository<D> {
    pub fn new(driver: D) -> Self {
        Self { driver }
    }
}

impl<D: KeyValueStorageDriver> OrderRepository for DriverOrderRepository<D> {
    fn save(&self, order: &Order) -> DomainResult<(), InfrastructureError> {
        let existing_version = match self.driver.get(order.id().value()) {
            Ok(raw) => match decode_order_record(&raw) {
                DomainResult::Ok(existing) => Some(existing.version()),
                DomainResult::Err(_) => {
                    return DomainResult::Err(InfrastructureError::new(
                        "REPOSITORY_ERROR",
                        "Corrupted order payload in storage",
                    ))
                }
            },
            Err(error) if error.kind() == ErrorKind::NotFound => None,
            Err(_) => {
                return DomainResult::Err(InfrastructureError::new(
                    "REPOSITORY_ERROR",
                    "Failed to read order before save",
                ))
            }
        };

        if let Some(existing_version) = existing_version {
            if existing_version != order.version() {
                return DomainResult::Err(InfrastructureError::new(
                    "CONFLICT",
                    &format!(
                        "Version conflict: expected {}, found {}",
                        order.version(),
                        existing_version
                    ),
                ));
            }
        }

        let payload = encode_order_record_with_version(order, order.version() + 1);
        match self.driver.put(order.id().value(), &payload) {
            Ok(()) => DomainResult::Ok(()),
            Err(_) => DomainResult::Err(InfrastructureError::new(
                "REPOSITORY_ERROR",
                "Failed to save order to storage",
            )),
        }
    }

    fn find_by_id(&self, order_id: &OrderId) -> DomainResult<Order, InfrastructureError> {
        match self.driver.get(order_id.value()) {
            Ok(raw) => decode_order_record(&raw),
            Err(error) if error.kind() == ErrorKind::NotFound => {
                DomainResult::Err(InfrastructureError::new(
                    "ORDER_NOT_FOUND",
                    &format!("Order not found: {}", order_id.value()),
                ))
            }
            Err(_) => DomainResult::Err(InfrastructureError::new(
                "REPOSITORY_ERROR",
                "Failed to read order from storage",
            )),
        }
    }
}

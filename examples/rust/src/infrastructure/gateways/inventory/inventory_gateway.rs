use crate::application::ports::inventory::inventory_port::{InventoryPort, ReserveStockItem};
use crate::domain::shared::errors::InfrastructureError;
use crate::domain::shared::result::DomainResult;
use crate::domain::value_objects::shared::identifiers::OrderId;
use crate::infrastructure::drivers::http::http_driver::HttpJsonDriver;

pub fn extract_http_status(raw_response: &str) -> u16 {
    raw_response
        .lines()
        .next()
        .and_then(|line| line.split_whitespace().nth(1))
        .and_then(|code| code.parse::<u16>().ok())
        .unwrap_or(500)
}

pub fn map_inventory_status(status: u16) -> DomainResult<(), InfrastructureError> {
    match status {
        200 => DomainResult::Ok(()),
        409 => DomainResult::Err(InfrastructureError::new(
            "INSUFFICIENT_STOCK",
            "Requested inventory is unavailable",
        )),
        _ => DomainResult::Err(InfrastructureError::new(
            "EXTERNAL_TIMEOUT",
            "Inventory service error",
        )),
    }
}

pub fn map_inventory_release_status(status: u16) -> DomainResult<(), InfrastructureError> {
    match status {
        200 => DomainResult::Ok(()),
        _ => DomainResult::Err(InfrastructureError::new(
            "EXTERNAL_TIMEOUT",
            "Inventory release error",
        )),
    }
}

pub struct InventoryGateway<D: HttpJsonDriver> {
    driver: D,
    reserve_url: String,
    release_url: String,
}

impl<D: HttpJsonDriver> InventoryGateway<D> {
    pub fn new(driver: D, endpoint_url: impl Into<String>) -> Self {
        let reserve_url = endpoint_url.into();
        let release_url = if reserve_url.ends_with("/reserve") {
            format!("{}/release", &reserve_url[..reserve_url.len() - "/reserve".len()])
        } else {
            reserve_url.clone()
        };
        Self {
            driver,
            reserve_url,
            release_url,
        }
    }

    pub fn new_with_urls(
        driver: D,
        reserve_url: impl Into<String>,
        release_url: impl Into<String>,
    ) -> Self {
        Self {
            driver,
            reserve_url: reserve_url.into(),
            release_url: release_url.into(),
        }
    }

    fn build_body(order_id: &OrderId, items: &[ReserveStockItem]) -> String {
        let items_json: Vec<String> = items
            .iter()
            .map(|item| {
                format!(
                    r#"{{"productId":"{}","quantity":{}}}"#,
                    item.product_id, item.quantity
                )
            })
            .collect();
        format!(
            r#"{{"orderId":"{}","items":[{}]}}"#,
            order_id.value(),
            items_json.join(",")
        )
    }
}

impl<D: HttpJsonDriver> InventoryPort for InventoryGateway<D> {
    fn reserve_stock(
        &self,
        order_id: &OrderId,
        items: &[ReserveStockItem],
    ) -> DomainResult<(), InfrastructureError> {
        let body = Self::build_body(order_id, items);
        match self.driver.post_json_raw(&self.reserve_url, &body) {
            Ok(raw) => map_inventory_status(extract_http_status(&raw)),
            Err(_) => DomainResult::Err(InfrastructureError::new(
                "EXTERNAL_TIMEOUT",
                "Inventory service request timed out",
            )),
        }
    }

    fn release_stock(
        &self,
        order_id: &OrderId,
        items: &[ReserveStockItem],
    ) -> DomainResult<(), InfrastructureError> {
        let body = Self::build_body(order_id, items);
        match self.driver.post_json_raw(&self.release_url, &body) {
            Ok(raw) => map_inventory_release_status(extract_http_status(&raw)),
            Err(_) => DomainResult::Err(InfrastructureError::new(
                "EXTERNAL_TIMEOUT",
                "Inventory release request timed out",
            )),
        }
    }
}

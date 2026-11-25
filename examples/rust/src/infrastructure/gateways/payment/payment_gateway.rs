use crate::application::ports::payment::payment_port::PaymentPort;
use crate::domain::shared::errors::InfrastructureError;
use crate::domain::shared::result::DomainResult;
use crate::domain::value_objects::shared::identifiers::OrderId;
use crate::domain::value_objects::shared::money::Money;
use crate::infrastructure::drivers::http::http_driver::HttpJsonDriver;
use crate::infrastructure::gateways::inventory::inventory_gateway::extract_http_status;

pub fn map_payment_status(status: u16) -> DomainResult<(), InfrastructureError> {
    match status {
        200 => DomainResult::Ok(()),
        402 => DomainResult::Err(InfrastructureError::new(
            "PAYMENT_DECLINED",
            "Payment gateway declined the charge",
        )),
        _ => DomainResult::Err(InfrastructureError::new(
            "EXTERNAL_TIMEOUT",
            "Payment service error",
        )),
    }
}

pub fn map_payment_refund_status(status: u16) -> DomainResult<(), InfrastructureError> {
    match status {
        200 => DomainResult::Ok(()),
        _ => DomainResult::Err(InfrastructureError::new(
            "EXTERNAL_TIMEOUT",
            "Payment refund error",
        )),
    }
}

pub struct PaymentGateway<D: HttpJsonDriver> {
    driver: D,
    charge_url: String,
    refund_url: String,
}

impl<D: HttpJsonDriver> PaymentGateway<D> {
    pub fn new(driver: D, endpoint_url: impl Into<String>) -> Self {
        let charge_url = endpoint_url.into();
        let refund_url = if charge_url.ends_with("/charge") {
            format!("{}/refund", &charge_url[..charge_url.len() - "/charge".len()])
        } else {
            charge_url.clone()
        };
        Self {
            driver,
            charge_url,
            refund_url,
        }
    }

    pub fn new_with_urls(
        driver: D,
        charge_url: impl Into<String>,
        refund_url: impl Into<String>,
    ) -> Self {
        Self {
            driver,
            charge_url: charge_url.into(),
            refund_url: refund_url.into(),
        }
    }

    fn build_body(order_id: &OrderId, amount: Money) -> String {
        format!(
            r#"{{"orderId":"{}","amount":{},"currency":"{}"}}"#,
            order_id.value(),
            amount.amount(),
            amount.currency().as_str()
        )
    }
}

impl<D: HttpJsonDriver> PaymentPort for PaymentGateway<D> {
    fn charge(
        &self,
        order_id: &OrderId,
        amount: Money,
    ) -> DomainResult<(), InfrastructureError> {
        let body = Self::build_body(order_id, amount);
        match self.driver.post_json_raw(&self.charge_url, &body) {
            Ok(raw) => map_payment_status(extract_http_status(&raw)),
            Err(_) => DomainResult::Err(InfrastructureError::new(
                "EXTERNAL_TIMEOUT",
                "Payment service request timed out",
            )),
        }
    }

    fn refund(
        &self,
        order_id: &OrderId,
        amount: Money,
    ) -> DomainResult<(), InfrastructureError> {
        let body = Self::build_body(order_id, amount);
        match self.driver.post_json_raw(&self.refund_url, &body) {
            Ok(raw) => map_payment_refund_status(extract_http_status(&raw)),
            Err(_) => DomainResult::Err(InfrastructureError::new(
                "EXTERNAL_TIMEOUT",
                "Payment refund request timed out",
            )),
        }
    }
}

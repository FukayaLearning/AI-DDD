use crate::domain::entities::order::order::{Order, OrderLine, OrderStatus};
use crate::domain::shared::errors::InfrastructureError;
use crate::domain::shared::result::DomainResult;
use crate::domain::value_objects::order::quantity::Quantity;
use crate::domain::value_objects::shared::identifiers::{CustomerId, OrderId, ProductId};
use crate::domain::value_objects::shared::money::{Currency, Money};

/// Persists the aggregate's durable state only. Transient domain events are
/// deliberately omitted from the record.
pub fn encode_order_record(order: &Order) -> String {
    encode_order_record_with_version(order, order.version())
}

pub fn encode_order_record_with_version(order: &Order, version: i64) -> String {
    let lines_part: Vec<String> = order
        .lines()
        .iter()
        .map(|line| {
            format!(
                "{}:{}:{}:{}",
                line.product_id().value(),
                line.quantity().value(),
                line.unit_price().amount(),
                line.unit_price().currency().as_str()
            )
        })
        .collect();
    format!(
        "id={}\ncustomerId={}\nstatus={}\nversion={}\nlines={}",
        order.id().value(),
        order.customer_id().value(),
        order.status().as_str(),
        version,
        lines_part.join(";")
    )
}

fn repository_error(message: &str) -> InfrastructureError {
    InfrastructureError::new("REPOSITORY_ERROR", message)
}

pub fn decode_order_record(raw: &str) -> DomainResult<Order, InfrastructureError> {
    let mut id_value = None;
    let mut customer_value = None;
    let mut status_value = None;
    let mut version_value = None;
    let mut lines_value = None;

    for line in raw.lines() {
        if let Some((key, value)) = line.split_once('=') {
            match key {
                "id" => id_value = Some(value),
                "customerId" => customer_value = Some(value),
                "status" => status_value = Some(value),
                "version" => version_value = Some(value),
                "lines" => lines_value = Some(value),
                // Legacy records may still contain an events field. Events are
                // not part of durable state, so it is intentionally ignored.
                _ => {}
            }
        }
    }

    let id_str = match id_value {
        Some(value) => value,
        None => return DomainResult::Err(repository_error("Missing id field")),
    };
    let customer_str = match customer_value {
        Some(value) => value,
        None => return DomainResult::Err(repository_error("Missing customerId field")),
    };
    let status_str = match status_value {
        Some(value) => value,
        None => return DomainResult::Err(repository_error("Missing status field")),
    };
    let lines_str = match lines_value {
        Some(value) => value,
        None => return DomainResult::Err(repository_error("Missing lines field")),
    };

    // Migration: records written before optimistic concurrency are version 0.
    let version: i64 = match version_value {
        Some(value) => match value.parse() {
            Ok(number) => number,
            Err(_) => return DomainResult::Err(repository_error("Invalid version")),
        },
        None => 0,
    };

    let order_id = match OrderId::new(id_str) {
        DomainResult::Ok(value) => value,
        DomainResult::Err(error) => return DomainResult::Err(repository_error(&error.message)),
    };
    let customer_id = match CustomerId::new(customer_str) {
        DomainResult::Ok(value) => value,
        DomainResult::Err(error) => return DomainResult::Err(repository_error(&error.message)),
    };
    let status = match OrderStatus::from_str(status_str) {
        DomainResult::Ok(value) => value,
        DomainResult::Err(error) => return DomainResult::Err(repository_error(&error.message)),
    };

    let mut lines = Vec::new();
    if !lines_str.is_empty() {
        for chunk in lines_str.split(';') {
            let parts: Vec<&str> = chunk.split(':').collect();
            if parts.len() != 4 {
                return DomainResult::Err(repository_error("Invalid line entry"));
            }
            let product_id = match ProductId::new(parts[0]) {
                DomainResult::Ok(value) => value,
                DomainResult::Err(error) => {
                    return DomainResult::Err(repository_error(&error.message))
                }
            };
            let quantity_number: i64 = match parts[1].parse() {
                Ok(number) => number,
                Err(_) => return DomainResult::Err(repository_error("Invalid quantity")),
            };
            let quantity = match Quantity::new(quantity_number) {
                DomainResult::Ok(value) => value,
                DomainResult::Err(error) => {
                    return DomainResult::Err(repository_error(&error.message))
                }
            };
            let amount: i64 = match parts[2].parse() {
                Ok(number) => number,
                Err(_) => return DomainResult::Err(repository_error("Invalid amount")),
            };
            let currency = match Currency::from_str(parts[3]) {
                DomainResult::Ok(value) => value,
                DomainResult::Err(error) => {
                    return DomainResult::Err(repository_error(&error.message))
                }
            };
            let unit_price = match Money::new(amount, currency) {
                DomainResult::Ok(value) => value,
                DomainResult::Err(error) => {
                    return DomainResult::Err(repository_error(&error.message))
                }
            };
            lines.push(OrderLine::new(product_id, quantity, unit_price));
        }
    }

    match Order::reconstitute(order_id, customer_id, lines, status, version) {
        DomainResult::Ok(order) => DomainResult::Ok(order),
        DomainResult::Err(error) => DomainResult::Err(repository_error(&error.message)),
    }
}

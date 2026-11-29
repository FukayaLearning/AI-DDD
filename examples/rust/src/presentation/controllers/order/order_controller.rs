use crate::application::dtos::order::order_dto::{PlaceOrderCommand, PlaceOrderLineInput};
use crate::application::services::order::order_service::OrderUseCases;
use crate::domain::shared::errors::OrderError;
use crate::domain::shared::result::DomainResult;
use crate::presentation::i18n::en::OrderMessages;
use crate::presentation::views::order::order_view::{
    escape_html, layout, localized_error, render_create_order_page, render_order_detail_page,
};
use std::io::{Read, Write};
use std::net::TcpStream;

fn parse_form(body: &str) -> Vec<(String, String)> {
    body.split('&')
        .filter_map(|pair| pair.split_once('='))
        .map(|(key, value)| (key.to_string(), value.replace('+', " ")))
        .collect()
}

fn values_for<'a>(form: &'a [(String, String)], key: &str) -> Vec<&'a str> {
    form.iter()
        .filter(|(name, _)| name.as_str() == key)
        .map(|(_, value)| value.as_str())
        .collect()
}

/// Parses repeated line fields. Missing or non-numeric values are represented
/// by values that the domain factories reject, so they surface as domain
/// validation errors instead of HTTP 500 responses.
fn parse_lines(form: &[(String, String)]) -> Vec<PlaceOrderLineInput> {
    let product_ids = values_for(form, "productId");
    let quantities = values_for(form, "quantity");
    let unit_amounts = values_for(form, "unitAmount");
    let currencies = values_for(form, "currency");
    let count = [
        product_ids.len(),
        quantities.len(),
        unit_amounts.len(),
        currencies.len(),
    ]
    .into_iter()
    .max()
    .unwrap_or(0);

    (0..count)
        .map(|index| PlaceOrderLineInput {
            product_id: product_ids.get(index).copied().unwrap_or("").to_string(),
            quantity: quantities
                .get(index)
                .and_then(|value| value.parse::<i64>().ok())
                .unwrap_or(0),
            unit_amount: unit_amounts
                .get(index)
                .and_then(|value| value.parse::<i64>().ok())
                .unwrap_or(-1),
            currency: currencies.get(index).copied().unwrap_or("").to_string(),
        })
        .collect()
}

fn error_page(status: u16, msg: &OrderMessages, title: &str, error: &OrderError) -> (u16, String) {
    (
        status,
        layout(
            msg.locale,
            title,
            &format!(
                "<div data-testid='error-banner'>{}: {}</div>",
                escape_html(error.code()),
                escape_html(localized_error(msg, error))
            ),
        ),
    )
}

fn not_found_page(msg: &OrderMessages) -> (u16, String) {
    (
        404,
        layout(
            msg.locale,
            msg.not_found_title,
            &format!(
                "<p data-testid='not-found'>{}</p>",
                escape_html(msg.not_found_body)
            ),
        ),
    )
}

// @implements REQ-ORD-004
pub fn handle_http_request<U: OrderUseCases>(
    use_cases: &U,
    method: &str,
    path: &str,
    body: &str,
    msg: &OrderMessages,
) -> (u16, String) {
    if method == "GET" {
        if path == "/" {
            return (200, render_create_order_page(None, msg));
        }
        if let Some(order_id) = path.strip_prefix("/orders/") {
            if !order_id.is_empty() && !order_id.contains('/') {
                return match use_cases.get_order(order_id) {
                    DomainResult::Ok(order) => {
                        (200, render_order_detail_page(&order, None, msg))
                    }
                    DomainResult::Err(error) => {
                        error_page(404, msg, msg.order_not_found_title, &error)
                    }
                };
            }
        }
        return not_found_page(msg);
    }

    if method == "POST" {
        if path == "/orders" {
            let form = parse_form(body);
            let command = PlaceOrderCommand {
                order_id: form
                    .iter()
                    .find(|(key, _)| key == "orderId")
                    .map(|(_, value)| value.clone())
                    .unwrap_or_default(),
                customer_id: form
                    .iter()
                    .find(|(key, _)| key == "customerId")
                    .map(|(_, value)| value.clone())
                    .unwrap_or_default(),
                lines: parse_lines(&form),
            };
            return match use_cases.place_order(command) {
                DomainResult::Ok(order) => (200, render_order_detail_page(&order, None, msg)),
                DomainResult::Err(error) => (422, render_create_order_page(Some(&error), msg)),
            };
        }
        if let Some(rest) = path.strip_prefix("/orders/") {
            if let Some(order_id) = rest.strip_suffix("/confirm") {
                return match use_cases.confirm_order(order_id) {
                    DomainResult::Ok(order) => (200, render_order_detail_page(&order, None, msg)),
                    DomainResult::Err(error) => match use_cases.get_order(order_id) {
                        DomainResult::Ok(current) => {
                            (422, render_order_detail_page(&current, Some(&error), msg))
                        }
                        DomainResult::Err(_) => {
                            error_page(404, msg, msg.order_not_found_title, &error)
                        }
                    },
                };
            }
            if let Some(order_id) = rest.strip_suffix("/cancel") {
                return match use_cases.cancel_order(order_id) {
                    DomainResult::Ok(order) => (200, render_order_detail_page(&order, None, msg)),
                    DomainResult::Err(error) => match use_cases.get_order(order_id) {
                        DomainResult::Ok(current) => {
                            (422, render_order_detail_page(&current, Some(&error), msg))
                        }
                        DomainResult::Err(_) => {
                            error_page(404, msg, msg.order_not_found_title, &error)
                        }
                    },
                };
            }
        }
    }

    not_found_page(msg)
}

pub fn serve_single_connection<U: OrderUseCases>(
    mut stream: TcpStream,
    use_cases: &U,
    msg: &OrderMessages,
) {
    let mut raw = Vec::new();
    let mut buf = [0u8; 4096];
    let mut header_end = None;
    let mut content_length = 0usize;

    loop {
        let n = match stream.read(&mut buf) {
            Ok(0) | Err(_) => break,
            Ok(n) => n,
        };
        raw.extend_from_slice(&buf[..n]);
        if header_end.is_none() {
            if let Some(position) = raw.windows(4).position(|window| window == b"\r\n\r\n") {
                header_end = Some(position + 4);
                let headers = String::from_utf8_lossy(&raw[..position]);
                for line in headers.lines() {
                    if let Some((key, value)) = line.split_once(':') {
                        if key.trim().eq_ignore_ascii_case("content-length") {
                            content_length = value.trim().parse().unwrap_or(0);
                        }
                    }
                }
            }
        }
        if let Some(end) = header_end {
            if raw.len() >= end + content_length {
                break;
            }
        }
    }

    let end = header_end.unwrap_or(raw.len());
    let head = String::from_utf8_lossy(&raw[..end]);
    let first_line = head.lines().next().unwrap_or("");
    let mut parts = first_line.split_whitespace();
    let method = parts.next().unwrap_or("");
    let path = parts.next().unwrap_or("");
    let body_slice = if raw.len() >= end + content_length {
        &raw[end..end + content_length]
    } else {
        &raw[end..]
    };
    let body = String::from_utf8_lossy(body_slice);

    let (status_code, html) = handle_http_request(use_cases, method, path, &body, msg);
    let status_text = match status_code {
        200 => "OK",
        422 => "Unprocessable Entity",
        _ => "Not Found",
    };
    let response = format!(
        "HTTP/1.1 {} {}\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
        status_code,
        status_text,
        html.len(),
        html
    );
    let _ = stream.write_all(response.as_bytes());
}

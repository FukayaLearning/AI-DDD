use crate::application::dtos::order::order_dto::OrderSummaryDto;
use crate::domain::shared::errors::OrderError;
use crate::presentation::i18n::en::OrderMessages;

pub fn localized_error<'a>(msg: &OrderMessages, err: &'a OrderError) -> &'a str {
    msg.error_message(err.code()).unwrap_or(err.message())
}

pub fn escape_html(text: &str) -> String {
    text.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}

pub fn layout(locale: &str, title: &str, content: &str) -> String {
    format!(
        "<!doctype html><html lang='{}'><head><meta charset='utf-8'><title>{}</title></head><body><main>{}</main></body></html>",
        escape_html(locale),
        escape_html(title),
        content
    )
}

fn render_line_row() -> String {
    r#"<div class="order-line">
  <input name="productId" placeholder="Product ID" />
  <input name="quantity" type="number" value="1" />
  <input name="unitAmount" type="number" value="1000" />
  <select name="currency"><option value="JPY">JPY</option><option value="USD">USD</option></select>
</div>"#
        .to_string()
}

pub fn render_create_order_page(error: Option<&OrderError>, msg: &OrderMessages) -> String {
    let banner = match error {
        Some(err) => format!(
            "<div data-testid='error-banner'>{}: {}</div>",
            escape_html(err.code()),
            escape_html(localized_error(msg, err))
        ),
        None => String::new(),
    };
    layout(
        msg.locale,
        msg.place_order_title,
        &format!(
            r#"<h1>{}</h1>{}
<form method="POST" action="/orders">
  <input name="orderId" placeholder="Order ID" />
  <input name="customerId" placeholder="Customer ID" />
  <div id="order-lines">{}</div>
  <button type="button" data-testid="add-line-btn" onclick="addOrderLine()">Add line</button>
  <button type="submit" data-testid="place-order-btn">{}</button>
</form>
<script>
function addOrderLine() {{
  var container = document.getElementById("order-lines");
  if (container.querySelectorAll(".order-line").length >= 5) return;
  var row = container.querySelector(".order-line").cloneNode(true);
  row.querySelectorAll("input").forEach(function (input) {{
    input.value = input.type === "number" ? (input.name === "quantity" ? "1" : "1000") : "";
  }});
  container.appendChild(row);
}}
</script>"#,
            escape_html(msg.place_order_title),
            banner,
            render_line_row(),
            escape_html(msg.place_order_button)
        ),
    )
}

pub fn render_order_detail_page(
    order: &OrderSummaryDto,
    error: Option<&OrderError>,
    msg: &OrderMessages,
) -> String {
    let banner = match error {
        Some(err) => format!(
            "<div data-testid='error-banner'>{}: {}</div>",
            escape_html(err.code()),
            escape_html(localized_error(msg, err))
        ),
        None => String::new(),
    };
    let rows: String = order
        .lines
        .iter()
        .map(|line| {
            format!(
                "<tr><td>{}</td><td>{}</td><td>{} {}</td></tr>",
                escape_html(&line.product_id),
                line.quantity,
                line.unit_price.amount(),
                line.unit_price.currency().as_str()
            )
        })
        .collect();
    let confirm_disabled = if order.can_confirm { "" } else { " disabled" };
    let cancel_disabled = if order.can_cancel { "" } else { " disabled" };
    let order_id = escape_html(&order.order_id);
    layout(
        msg.locale,
        &format!("{} {}", msg.order_prefix, order.order_id),
        &format!(
            r#"<h1>{} {}</h1>{}
<p>{}: <span data-testid="customer-id">{}</span></p>
<p>{}: <span data-testid="order-status">{}</span></p>
<p>{}: <span data-testid="order-total">{} {}</span></p>
<table><tbody data-testid="order-lines">{}</tbody></table>
<form method="POST" action="/orders/{}/confirm"><button type="submit" data-testid="confirm-btn"{}>{}</button></form>
<form method="POST" action="/orders/{}/cancel"><button type="submit" data-testid="cancel-btn"{}>{}</button></form>"#,
            escape_html(msg.order_prefix),
            order_id,
            banner,
            escape_html(msg.customer_label),
            escape_html(&order.customer_id),
            escape_html(msg.status_label),
            order.status.as_str(),
            escape_html(msg.total_label),
            order.total.amount(),
            order.total.currency().as_str(),
            rows,
            order_id,
            confirm_disabled,
            escape_html(msg.confirm_button),
            order_id,
            cancel_disabled,
            escape_html(msg.cancel_button)
        ),
    )
}

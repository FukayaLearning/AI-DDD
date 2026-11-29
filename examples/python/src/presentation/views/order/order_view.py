from html import escape
from src.application.dtos.order.order_dto import OrderSummaryDto
from src.domain.shared.errors import OrderError
from src.presentation.i18n.en import MESSAGES as EN_MESSAGES


def localize_error(messages: dict, error: OrderError) -> str:
    localized = messages.get("errorMessages", {})
    return localized.get(error.code, error.message)


def layout(locale: str, title: str, content: str) -> str:
    return f"<!doctype html><html lang='{escape(locale)}'><head><meta charset='utf-8'><title>{escape(title)}</title></head><body><main>{content}</main></body></html>"


def _render_line_row() -> str:
    return """<div class="order-line">
  <input name="productId" placeholder="Product ID" />
  <input name="quantity" type="number" value="1" />
  <input name="unitAmount" type="number" value="1000" />
  <select name="currency"><option value="JPY">JPY</option><option value="USD">USD</option></select>
</div>"""


_ADD_LINE_SCRIPT = """<script>
function addOrderLine() {
  var container = document.getElementById("order-lines");
  if (container.querySelectorAll(".order-line").length >= 5) return;
  var row = container.querySelector(".order-line").cloneNode(true);
  row.querySelectorAll("input").forEach(function (input) {
    input.value = input.type === "number" ? (input.name === "quantity" ? "1" : "1000") : "";
  });
  container.appendChild(row);
}
</script>"""


def render_create_order_page(error: OrderError | None, messages: dict = EN_MESSAGES) -> str:
    banner = ""
    if error is not None:
        banner = f"<div data-testid='error-banner'>{escape(error.code)}: {escape(localize_error(messages, error))}</div>"
    return layout(
        messages["locale"],
        messages["placeOrderTitle"],
        f"""<h1>{escape(messages["placeOrderTitle"])}</h1>
{banner}
<form method="POST" action="/orders">
  <input name="orderId" placeholder="Order ID" />
  <input name="customerId" placeholder="Customer ID" />
  <div id="order-lines">{_render_line_row()}</div>
  <button type="button" data-testid="add-line-btn" onclick="addOrderLine()">Add line</button>
  <button type="submit" data-testid="place-order-btn">{escape(messages["placeOrderButton"])}</button>
</form>
{_ADD_LINE_SCRIPT}""",
    )


def render_order_detail_page(
    order: OrderSummaryDto,
    error: OrderError | None,
    messages: dict = EN_MESSAGES,
) -> str:
    banner = ""
    if error is not None:
        banner = f"<div data-testid='error-banner'>{escape(error.code)}: {escape(localize_error(messages, error))}</div>"
    rows = "".join(
        f"<tr><td>{escape(l.product_id)}</td><td>{l.quantity}</td><td>{l.unit_price.amount} {l.unit_price.currency}</td></tr>"
        for l in order.lines
    )
    confirm_disabled = "" if order.can_confirm else " disabled"
    cancel_disabled = "" if order.can_cancel else " disabled"
    oid = escape(order.order_id)
    return layout(
        messages["locale"],
        f"{messages['orderPrefix']} {order.order_id}",
        f"""<h1>{escape(messages["orderPrefix"])} {oid}</h1>
{banner}
<p>{escape(messages["customerLabel"])}: <span data-testid="customer-id">{escape(order.customer_id)}</span></p>
<p>{escape(messages["statusLabel"])}: <span data-testid="order-status">{order.status}</span></p>
<p>{escape(messages["totalLabel"])}: <span data-testid="order-total">{order.total.amount} {order.total.currency}</span></p>
<table><tbody data-testid="order-lines">{rows}</tbody></table>
<form method="POST" action="/orders/{oid}/confirm">
  <button type="submit" data-testid="confirm-btn"{confirm_disabled}>{escape(messages["confirmButton"])}</button>
</form>
<form method="POST" action="/orders/{oid}/cancel">
  <button type="submit" data-testid="cancel-btn"{cancel_disabled}>{escape(messages["cancelButton"])}</button>
</form>""",
    )

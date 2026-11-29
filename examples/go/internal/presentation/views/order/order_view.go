package orderview

import (
	"fmt"
	"html"
	"strings"

	orderdto "example.com/ordering-go/internal/application/dtos/order"
	"example.com/ordering-go/internal/domain/shared"
	"example.com/ordering-go/internal/presentation/i18n"
)

func LocalizeError(msg i18n.OrderMessages, err *shared.OrderError) string {
	if err == nil {
		return ""
	}
	if localized, ok := msg.ErrorMessages[err.Code]; ok {
		return localized
	}
	return err.Message
}

func RenderLayout(locale, title, content string) string {
	return fmt.Sprintf("<!doctype html><html lang='%s'><head><meta charset='utf-8'><title>%s</title></head><body><main>%s</main></body></html>", html.EscapeString(locale), html.EscapeString(title), content)
}

func renderErrorBanner(err *shared.OrderError, msg i18n.OrderMessages) string {
	if err == nil {
		return ""
	}
	return fmt.Sprintf("<div data-testid='error-banner'>%s: %s</div>", html.EscapeString(err.Code), html.EscapeString(LocalizeError(msg, err)))
}

func renderLineRow() string {
	return `<div class="order-line">
  <input name="productId" placeholder="Product ID" />
  <input name="quantity" type="number" value="1" />
  <input name="unitAmount" type="number" value="1000" />
  <select name="currency"><option value="JPY">JPY</option><option value="USD">USD</option></select>
</div>`
}

func RenderCreateOrderPage(err *shared.OrderError, msg i18n.OrderMessages) string {
	form := fmt.Sprintf(`<h1>%s</h1>%s
<form method="POST" action="/orders">
  <input name="orderId" placeholder="Order ID" />
  <input name="customerId" placeholder="Customer ID" />
  <div id="order-lines">%s</div>
  <button type="button" data-testid="add-line-btn" onclick="addOrderLine()">Add line</button>
  <button type="submit" data-testid="place-order-btn">%s</button>
</form>
<script>
function addOrderLine() {
  var container = document.getElementById("order-lines");
  if (container.querySelectorAll(".order-line").length >= 5) return;
  var row = container.querySelector(".order-line").cloneNode(true);
  row.querySelectorAll("input").forEach(function (input) {
    input.value = input.type === "number" ? (input.name === "quantity" ? "1" : "1000") : "";
  });
  container.appendChild(row);
}
</script>`, html.EscapeString(msg.PlaceOrderTitle), renderErrorBanner(err, msg), renderLineRow(), html.EscapeString(msg.PlaceOrderButton))
	return RenderLayout(msg.Locale, msg.PlaceOrderTitle, form)
}

func RenderOrderDetailPage(order orderdto.OrderSummaryDto, err *shared.OrderError, msg i18n.OrderMessages) string {
	var rows strings.Builder
	for _, line := range order.Lines {
		rows.WriteString(fmt.Sprintf("<tr><td>%s</td><td>%d</td><td>%d %s</td></tr>", html.EscapeString(line.ProductId), line.Quantity, line.UnitPrice.Amount(), line.UnitPrice.Currency()))
	}
	confirmDisabled := ""
	if !order.CanConfirm {
		confirmDisabled = " disabled"
	}
	cancelDisabled := ""
	if !order.CanCancel {
		cancelDisabled = " disabled"
	}
	oid := html.EscapeString(order.OrderId)
	content := fmt.Sprintf(`<h1>%s %s</h1>%s
<p>%s: <span data-testid="customer-id">%s</span></p>
<p>%s: <span data-testid="order-status">%s</span></p>
<p>%s: <span data-testid="order-total">%d %s</span></p>
<table><tbody data-testid="order-lines">%s</tbody></table>
<form method="POST" action="/orders/%s/confirm"><button type="submit" data-testid="confirm-btn"%s>%s</button></form>
<form method="POST" action="/orders/%s/cancel"><button type="submit" data-testid="cancel-btn"%s>%s</button></form>`,
		html.EscapeString(msg.OrderPrefix), oid, renderErrorBanner(err, msg),
		html.EscapeString(msg.CustomerLabel), html.EscapeString(order.CustomerId),
		html.EscapeString(msg.StatusLabel), order.Status,
		html.EscapeString(msg.TotalLabel), order.Total.Amount(), order.Total.Currency(),
		rows.String(), oid, confirmDisabled, html.EscapeString(msg.ConfirmButton),
		oid, cancelDisabled, html.EscapeString(msg.CancelButton))
	return RenderLayout(msg.Locale, fmt.Sprintf("%s %s", msg.OrderPrefix, order.OrderId), content)
}

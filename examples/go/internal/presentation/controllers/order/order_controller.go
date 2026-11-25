package ordercontroller

import (
	"fmt"
	"html"
	"net/http"
	"net/url"
	"strconv"
	"strings"

	orderdto "example.com/ordering-go/internal/application/dtos/order"
	"example.com/ordering-go/internal/domain/shared"
	sharedvo "example.com/ordering-go/internal/domain/value_objects/shared"
	"example.com/ordering-go/internal/presentation/i18n"
	orderview "example.com/ordering-go/internal/presentation/views/order"
)

func orderErrorPtr(err shared.OrderError) *shared.OrderError {
	return &err
}

func parseLines(form url.Values) []orderdto.PlaceOrderLineInput {
	productIds := form["productId"]
	quantities := form["quantity"]
	unitAmounts := form["unitAmount"]
	currencies := form["currency"]
	count := 0
	for _, length := range []int{len(productIds), len(quantities), len(unitAmounts), len(currencies)} {
		if length > count {
			count = length
		}
	}
	lines := make([]orderdto.PlaceOrderLineInput, 0, count)
	for i := 0; i < count; i++ {
		productId := ""
		if i < len(productIds) {
			productId = productIds[i]
		}
		quantity := 0
		if i < len(quantities) {
			if parsed, err := strconv.Atoi(quantities[i]); err == nil {
				quantity = parsed
			}
		}
		unitAmount := int64(-1)
		if i < len(unitAmounts) {
			if parsed, err := strconv.ParseInt(unitAmounts[i], 10, 64); err == nil {
				unitAmount = parsed
			}
		}
		currency := sharedvo.Currency("")
		if i < len(currencies) {
			currency = sharedvo.Currency(currencies[i])
		}
		lines = append(lines, orderdto.PlaceOrderLineInput{
			ProductId:  productId,
			Quantity:   quantity,
			UnitAmount: unitAmount,
			Currency:   currency,
		})
	}
	return lines
}

func renderNotFound(w http.ResponseWriter, msg i18n.OrderMessages) {
	w.WriteHeader(http.StatusNotFound)
	_, _ = w.Write([]byte(orderview.RenderLayout(msg.Locale, msg.NotFoundTitle, fmt.Sprintf("<p data-testid='not-found'>%s</p>", html.EscapeString(msg.NotFoundBody)))))
}

// @implements REQ-ORD-004
func NewOrderWebHandler(useCases orderdto.OrderUseCases, msg i18n.OrderMessages) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		if r.Method == http.MethodGet {
			if r.URL.Path == "/" {
				w.WriteHeader(http.StatusOK)
				_, _ = w.Write([]byte(orderview.RenderCreateOrderPage(nil, msg)))
				return
			}
			if strings.HasPrefix(r.URL.Path, "/orders/") && !strings.Contains(strings.TrimPrefix(r.URL.Path, "/orders/"), "/") {
				orderId, _ := url.PathUnescape(strings.TrimPrefix(r.URL.Path, "/orders/"))
				res := useCases.GetOrder(orderId)
				if !res.Ok {
					w.WriteHeader(http.StatusNotFound)
					_, _ = w.Write([]byte(orderview.RenderLayout(msg.Locale, msg.OrderNotFoundTitle, fmt.Sprintf("<div data-testid='error-banner'>%s: %s</div>", html.EscapeString(res.Error.Code), html.EscapeString(orderview.LocalizeError(msg, res.Error))))))
					return
				}
				w.WriteHeader(http.StatusOK)
				_, _ = w.Write([]byte(orderview.RenderOrderDetailPage(res.Value, nil, msg)))
				return
			}
			renderNotFound(w, msg)
			return
		}

		if r.Method == http.MethodPost {
			if r.URL.Path == "/orders" {
				if err := r.ParseForm(); err != nil {
					parseErr := shared.NewOrderErrorFromDomain(shared.NewDomainError("EMPTY_ORDER_LINES", "Malformed form data"))
					w.WriteHeader(http.StatusUnprocessableEntity)
					_, _ = w.Write([]byte(orderview.RenderCreateOrderPage(orderErrorPtr(parseErr), msg)))
					return
				}
				res := useCases.PlaceOrder(orderdto.PlaceOrderCommand{
					OrderId:    r.FormValue("orderId"),
					CustomerId: r.FormValue("customerId"),
					Lines:      parseLines(r.Form),
				})
				if !res.Ok {
					w.WriteHeader(http.StatusUnprocessableEntity)
					_, _ = w.Write([]byte(orderview.RenderCreateOrderPage(res.Error, msg)))
					return
				}
				w.WriteHeader(http.StatusOK)
				_, _ = w.Write([]byte(orderview.RenderOrderDetailPage(res.Value, nil, msg)))
				return
			}
			if strings.HasPrefix(r.URL.Path, "/orders/") && strings.HasSuffix(r.URL.Path, "/confirm") {
				rawId := strings.TrimSuffix(strings.TrimPrefix(r.URL.Path, "/orders/"), "/confirm")
				orderId, _ := url.PathUnescape(rawId)
				res := useCases.ConfirmOrder(orderId)
				if !res.Ok {
					cur := useCases.GetOrder(orderId)
					if !cur.Ok {
						w.WriteHeader(http.StatusNotFound)
						_, _ = w.Write([]byte(orderview.RenderLayout(msg.Locale, msg.OrderNotFoundTitle, fmt.Sprintf("<div data-testid='error-banner'>%s: %s</div>", html.EscapeString(res.Error.Code), html.EscapeString(orderview.LocalizeError(msg, res.Error))))))
						return
					}
					w.WriteHeader(http.StatusUnprocessableEntity)
					_, _ = w.Write([]byte(orderview.RenderOrderDetailPage(cur.Value, res.Error, msg)))
					return
				}
				w.WriteHeader(http.StatusOK)
				_, _ = w.Write([]byte(orderview.RenderOrderDetailPage(res.Value, nil, msg)))
				return
			}
			if strings.HasPrefix(r.URL.Path, "/orders/") && strings.HasSuffix(r.URL.Path, "/cancel") {
				rawId := strings.TrimSuffix(strings.TrimPrefix(r.URL.Path, "/orders/"), "/cancel")
				orderId, _ := url.PathUnescape(rawId)
				res := useCases.CancelOrder(orderId)
				if !res.Ok {
					cur := useCases.GetOrder(orderId)
					if !cur.Ok {
						w.WriteHeader(http.StatusNotFound)
						_, _ = w.Write([]byte(orderview.RenderLayout(msg.Locale, msg.OrderNotFoundTitle, fmt.Sprintf("<div data-testid='error-banner'>%s: %s</div>", html.EscapeString(res.Error.Code), html.EscapeString(orderview.LocalizeError(msg, res.Error))))))
						return
					}
					w.WriteHeader(http.StatusUnprocessableEntity)
					_, _ = w.Write([]byte(orderview.RenderOrderDetailPage(cur.Value, res.Error, msg)))
					return
				}
				w.WriteHeader(http.StatusOK)
				_, _ = w.Write([]byte(orderview.RenderOrderDetailPage(res.Value, nil, msg)))
				return
			}
		}

		renderNotFound(w, msg)
	})
}

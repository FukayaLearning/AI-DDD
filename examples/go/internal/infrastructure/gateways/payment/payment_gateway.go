package paymentgw

import (
	"encoding/json"
	"io"
	"net/http"
	"strings"

	"example.com/ordering-go/internal/domain/shared"
	sharedvo "example.com/ordering-go/internal/domain/value_objects/shared"
	httpdrv "example.com/ordering-go/internal/infrastructure/drivers/http"
)

func MapPaymentHttpStatus(status int) shared.Result[struct{}, shared.InfrastructureError] {
	if status == http.StatusOK {
		return shared.Success[struct{}, shared.InfrastructureError](struct{}{})
	}
	if status == http.StatusPaymentRequired {
		return shared.Failure[struct{}, shared.InfrastructureError](
			shared.NewInfrastructureError("PAYMENT_DECLINED", "Payment gateway declined the charge"),
		)
	}
	return shared.Failure[struct{}, shared.InfrastructureError](
		shared.NewInfrastructureError("EXTERNAL_TIMEOUT", "Payment service error"),
	)
}

func MapPaymentRefundStatus(status int) shared.Result[struct{}, shared.InfrastructureError] {
	if status == http.StatusOK {
		return shared.Success[struct{}, shared.InfrastructureError](struct{}{})
	}
	return shared.Failure[struct{}, shared.InfrastructureError](
		shared.NewInfrastructureError("EXTERNAL_TIMEOUT", "Payment refund error"),
	)
}

type PaymentGateway struct {
	driver      httpdrv.HttpJsonDriver
	endpointURL string
	refundURL   string
}

func deriveRefundURL(endpointURL string) string {
	if strings.HasSuffix(endpointURL, "/charge") {
		return strings.TrimSuffix(endpointURL, "/charge") + "/refund"
	}
	return endpointURL
}

func NewPaymentGateway(driver httpdrv.HttpJsonDriver, endpointURL string) *PaymentGateway {
	return &PaymentGateway{driver: driver, endpointURL: endpointURL, refundURL: deriveRefundURL(endpointURL)}
}

func (g *PaymentGateway) post(url string, orderId sharedvo.OrderId, amount sharedvo.Money) (*http.Response, error) {
	body, _ := json.Marshal(map[string]any{
		"orderId":  orderId.Value(),
		"amount":   amount.Amount(),
		"currency": amount.Currency(),
	})
	return g.driver.PostJson(url, string(body))
}

func (g *PaymentGateway) Charge(orderId sharedvo.OrderId, amount sharedvo.Money) shared.Result[struct{}, shared.InfrastructureError] {
	resp, err := g.post(g.endpointURL, orderId, amount)
	if err != nil {
		return shared.Failure[struct{}, shared.InfrastructureError](
			shared.NewInfrastructureError("EXTERNAL_TIMEOUT", "Payment service timed out"),
		)
	}
	defer resp.Body.Close()
	_, _ = io.ReadAll(resp.Body)
	return MapPaymentHttpStatus(resp.StatusCode)
}

func (g *PaymentGateway) Refund(orderId sharedvo.OrderId, amount sharedvo.Money) shared.Result[struct{}, shared.InfrastructureError] {
	resp, err := g.post(g.refundURL, orderId, amount)
	if err != nil {
		return shared.Failure[struct{}, shared.InfrastructureError](
			shared.NewInfrastructureError("EXTERNAL_TIMEOUT", "Payment refund request timed out"),
		)
	}
	defer resp.Body.Close()
	_, _ = io.ReadAll(resp.Body)
	return MapPaymentRefundStatus(resp.StatusCode)
}

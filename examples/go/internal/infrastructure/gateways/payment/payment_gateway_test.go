package paymentgw_test

import (
	"errors"
	"io"
	"net/http"
	"strings"
	"testing"

	sharedvo "example.com/ordering-go/internal/domain/value_objects/shared"
	paymentgw "example.com/ordering-go/internal/infrastructure/gateways/payment"
)

type mockHttp struct {
	status int
	err    error
}

func (m mockHttp) PostJson(string, string) (*http.Response, error) {
	if m.err != nil {
		return nil, m.err
	}
	return &http.Response{StatusCode: m.status, Body: io.NopCloser(strings.NewReader("{}"))}, nil
}

// UT-ORD-019
func TestUT_ORD_019_PaymentChargeResponses(t *testing.T) {
	orderId := sharedvo.NewOrderId("ORD-1").Value
	amount := sharedvo.NewMoney(100, sharedvo.CurrencyJPY).Value
	if !paymentgw.NewPaymentGateway(mockHttp{status: 200}, "http://pay/charge").Charge(orderId, amount).Ok {
		t.Fatalf("expected charge success")
	}
	if paymentgw.NewPaymentGateway(mockHttp{status: 402}, "http://pay/charge").Charge(orderId, amount).Error.Code != "PAYMENT_DECLINED" {
		t.Fatalf("expected PAYMENT_DECLINED")
	}
}

// UT-ORD-020
func TestUT_ORD_020_PaymentChargeFailures(t *testing.T) {
	orderId := sharedvo.NewOrderId("ORD-1").Value
	amount := sharedvo.NewMoney(100, sharedvo.CurrencyJPY).Value
	if paymentgw.NewPaymentGateway(mockHttp{status: 503}, "http://pay/charge").Charge(orderId, amount).Error.Code != "EXTERNAL_TIMEOUT" {
		t.Fatalf("expected EXTERNAL_TIMEOUT for 503")
	}
	if paymentgw.NewPaymentGateway(mockHttp{err: errors.New("timeout")}, "http://pay/charge").Charge(orderId, amount).Error.Code != "EXTERNAL_TIMEOUT" {
		t.Fatalf("expected EXTERNAL_TIMEOUT for transport failure")
	}
}

// UT-ORD-062
func TestUT_ORD_062_PaymentRefundResponses(t *testing.T) {
	orderId := sharedvo.NewOrderId("ORD-1").Value
	amount := sharedvo.NewMoney(100, sharedvo.CurrencyJPY).Value
	if !paymentgw.NewPaymentGateway(mockHttp{status: 200}, "http://pay").Refund(orderId, amount).Ok {
		t.Fatalf("expected refund success with a non-charge endpoint")
	}
	if !paymentgw.NewPaymentGateway(mockHttp{status: 200}, "http://pay/charge").Refund(orderId, amount).Ok {
		t.Fatalf("expected refund success with a derived refund endpoint")
	}
	if paymentgw.NewPaymentGateway(mockHttp{status: 500}, "http://pay/charge").Refund(orderId, amount).Error.Code != "EXTERNAL_TIMEOUT" {
		t.Fatalf("expected EXTERNAL_TIMEOUT for refund 500")
	}
	if paymentgw.NewPaymentGateway(mockHttp{err: errors.New("timeout")}, "http://pay/charge").Refund(orderId, amount).Error.Code != "EXTERNAL_TIMEOUT" {
		t.Fatalf("expected EXTERNAL_TIMEOUT for refund transport failure")
	}
}

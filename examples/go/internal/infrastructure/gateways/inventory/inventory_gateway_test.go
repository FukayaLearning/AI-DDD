package inventorygw_test

import (
	"errors"
	"io"
	"net/http"
	"strings"
	"testing"

	inventoryport "example.com/ordering-go/internal/application/ports/inventory"
	sharedvo "example.com/ordering-go/internal/domain/value_objects/shared"
	inventorygw "example.com/ordering-go/internal/infrastructure/gateways/inventory"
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

func items() []inventoryport.ReserveStockItem {
	return []inventoryport.ReserveStockItem{{ProductID: "P1", Quantity: 3}}
}

// UT-ORD-017
func TestUT_ORD_017_InventoryReserveResponses(t *testing.T) {
	orderId := sharedvo.NewOrderId("ORD-1").Value
	if !inventorygw.NewInventoryGateway(mockHttp{status: 200}, "http://inv/reserve").ReserveStock(orderId, items()).Ok {
		t.Fatalf("expected reserve success")
	}
	if inventorygw.NewInventoryGateway(mockHttp{status: 409}, "http://inv/reserve").ReserveStock(orderId, items()).Error.Code != "INSUFFICIENT_STOCK" {
		t.Fatalf("expected INSUFFICIENT_STOCK")
	}
}

// UT-ORD-018
func TestUT_ORD_018_InventoryReserveFailures(t *testing.T) {
	orderId := sharedvo.NewOrderId("ORD-1").Value
	if inventorygw.NewInventoryGateway(mockHttp{status: 500}, "http://inv/reserve").ReserveStock(orderId, items()).Error.Code != "EXTERNAL_TIMEOUT" {
		t.Fatalf("expected EXTERNAL_TIMEOUT for 500")
	}
	if inventorygw.NewInventoryGateway(mockHttp{err: errors.New("timeout")}, "http://inv/reserve").ReserveStock(orderId, items()).Error.Code != "EXTERNAL_TIMEOUT" {
		t.Fatalf("expected EXTERNAL_TIMEOUT for transport failure")
	}
}

// UT-ORD-061
func TestUT_ORD_061_InventoryReleaseResponses(t *testing.T) {
	orderId := sharedvo.NewOrderId("ORD-1").Value
	if !inventorygw.NewInventoryGateway(mockHttp{status: 200}, "http://inv").ReleaseStock(orderId, items()).Ok {
		t.Fatalf("expected release success with a non-reserve endpoint")
	}
	if !inventorygw.NewInventoryGateway(mockHttp{status: 200}, "http://inv/reserve").ReleaseStock(orderId, items()).Ok {
		t.Fatalf("expected release success with a derived release endpoint")
	}
	if inventorygw.NewInventoryGateway(mockHttp{status: 500}, "http://inv/reserve").ReleaseStock(orderId, items()).Error.Code != "EXTERNAL_TIMEOUT" {
		t.Fatalf("expected EXTERNAL_TIMEOUT for release 500")
	}
	if inventorygw.NewInventoryGateway(mockHttp{err: errors.New("timeout")}, "http://inv/reserve").ReleaseStock(orderId, items()).Error.Code != "EXTERNAL_TIMEOUT" {
		t.Fatalf("expected EXTERNAL_TIMEOUT for release transport failure")
	}
}

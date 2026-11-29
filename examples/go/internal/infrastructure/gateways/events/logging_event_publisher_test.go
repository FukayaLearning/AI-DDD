package eventsgw_test

import (
	"bytes"
	"strings"
	"testing"

	domainorder "example.com/ordering-go/internal/domain/entities/order"
	ordervo "example.com/ordering-go/internal/domain/value_objects/order"
	sharedvo "example.com/ordering-go/internal/domain/value_objects/shared"
	eventsgw "example.com/ordering-go/internal/infrastructure/gateways/events"
)

// UT-ORD-065
func TestUT_ORD_065_LoggingEventPublisher(t *testing.T) {
	order := domainorder.NewOrder(
		sharedvo.NewOrderId("ORD-1").Value,
		sharedvo.NewCustomerId("CUST-1").Value,
		[]domainorder.OrderLine{
			domainorder.NewOrderLine(
				sharedvo.NewProductId("P1").Value,
				ordervo.NewQuantity(1).Value,
				sharedvo.NewMoney(100, sharedvo.CurrencyJPY).Value,
			),
		},
	).Value
	confirmed := order.Confirm().Value
	events := confirmed.PullEvents()

	var buffer bytes.Buffer
	publisher := eventsgw.NewLoggingEventPublisher()
	publisher.Out = &buffer
	if !publisher.Publish(events).Ok {
		t.Fatalf("expected publish success")
	}
	if !strings.Contains(buffer.String(), "DOMAIN_EVENT") {
		t.Fatalf("expected DOMAIN_EVENT output")
	}
	if !publisher.Publish(nil).Ok {
		t.Fatalf("expected empty publish success")
	}
}

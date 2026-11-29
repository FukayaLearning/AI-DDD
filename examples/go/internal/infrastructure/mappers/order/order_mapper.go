package ordermapper

import (
	domainorder "example.com/ordering-go/internal/domain/entities/order"
	"example.com/ordering-go/internal/domain/shared"
	ordervo "example.com/ordering-go/internal/domain/value_objects/order"
	sharedvo "example.com/ordering-go/internal/domain/value_objects/shared"
)

type OrderLineRecord struct {
	ProductID  string            `json:"productId"`
	Quantity   int               `json:"quantity"`
	UnitAmount int64             `json:"unitAmount"`
	Currency   sharedvo.Currency `json:"currency"`
}

// OrderRecord is the persisted shape. Transient domain events are deliberately absent.
type OrderRecord struct {
	ID         string                  `json:"id"`
	CustomerID string                  `json:"customerId"`
	Status     domainorder.OrderStatus `json:"status"`
	Version    int                     `json:"version"`
	Lines      []OrderLineRecord       `json:"lines"`
}

func ToOrderRecord(order domainorder.Order) OrderRecord {
	lines := make([]OrderLineRecord, len(order.Lines()))
	for i, line := range order.Lines() {
		lines[i] = OrderLineRecord{
			ProductID:  line.ProductID().Value(),
			Quantity:   line.Quantity().Value(),
			UnitAmount: line.UnitPrice().Amount(),
			Currency:   line.UnitPrice().Currency(),
		}
	}
	return OrderRecord{
		ID:         order.ID().Value(),
		CustomerID: order.CustomerID().Value(),
		Status:     order.Status(),
		Version:    order.Version(),
		Lines:      lines,
	}
}

func repositoryFailure(message string) shared.Result[domainorder.Order, shared.InfrastructureError] {
	return shared.Failure[domainorder.Order, shared.InfrastructureError](
		shared.NewInfrastructureError("REPOSITORY_ERROR", message),
	)
}

func FromOrderRecord(record OrderRecord) shared.Result[domainorder.Order, shared.InfrastructureError] {
	idRes := sharedvo.NewOrderId(record.ID)
	if !idRes.Ok {
		return repositoryFailure(idRes.Error.Message)
	}
	customerRes := sharedvo.NewCustomerId(record.CustomerID)
	if !customerRes.Ok {
		return repositoryFailure(customerRes.Error.Message)
	}
	lines := make([]domainorder.OrderLine, 0, len(record.Lines))
	for _, item := range record.Lines {
		productRes := sharedvo.NewProductId(item.ProductID)
		if !productRes.Ok {
			return repositoryFailure(productRes.Error.Message)
		}
		quantityRes := ordervo.NewQuantity(item.Quantity)
		if !quantityRes.Ok {
			return repositoryFailure(quantityRes.Error.Message)
		}
		moneyRes := sharedvo.NewMoney(item.UnitAmount, item.Currency)
		if !moneyRes.Ok {
			return repositoryFailure(moneyRes.Error.Message)
		}
		lines = append(lines, domainorder.NewOrderLine(productRes.Value, quantityRes.Value, moneyRes.Value))
	}
	version := record.Version
	orderRes := domainorder.RehydrateOrder(idRes.Value, customerRes.Value, lines, record.Status, version)
	if !orderRes.Ok {
		return repositoryFailure(orderRes.Error.Message)
	}
	return shared.Success[domainorder.Order, shared.InfrastructureError](orderRes.Value)
}

package orderdto

import (
	domainorder "example.com/ordering-go/internal/domain/entities/order"
	"example.com/ordering-go/internal/domain/shared"
	sharedvo "example.com/ordering-go/internal/domain/value_objects/shared"
)

type PlaceOrderLineInput struct {
	ProductId  string
	Quantity   int
	UnitAmount int64
	Currency   sharedvo.Currency
}

type PlaceOrderCommand struct {
	OrderId    string
	CustomerId string
	Lines      []PlaceOrderLineInput
}

type OrderLineDto struct {
	ProductId string
	Quantity  int
	UnitPrice sharedvo.Money
}

type OrderSummaryDto struct {
	OrderId    string
	CustomerId string
	Status     domainorder.OrderStatus
	Version    int
	Total      sharedvo.Money
	CanConfirm bool
	CanCancel  bool
	Lines      []OrderLineDto
}

type OrderUseCases interface {
	PlaceOrder(cmd PlaceOrderCommand) shared.Result[OrderSummaryDto, shared.OrderError]
	ConfirmOrder(orderId string) shared.Result[OrderSummaryDto, shared.OrderError]
	CancelOrder(orderId string) shared.Result[OrderSummaryDto, shared.OrderError]
	GetOrder(orderId string) shared.Result[OrderSummaryDto, shared.OrderError]
}

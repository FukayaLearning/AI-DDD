package order

import (
	"example.com/ordering-go/internal/domain/shared"
	ordervo "example.com/ordering-go/internal/domain/value_objects/order"
	sharedvo "example.com/ordering-go/internal/domain/value_objects/shared"
)

type OrderStatus string

const (
	StatusDraft     OrderStatus = "Draft"
	StatusConfirmed OrderStatus = "Confirmed"
	StatusCancelled OrderStatus = "Cancelled"
)

// OrderLine is an aggregate-internal value object; it has no identity of its own.
type OrderLine struct {
	productId sharedvo.ProductId
	quantity  ordervo.Quantity
	unitPrice sharedvo.Money
}

func NewOrderLine(productId sharedvo.ProductId, quantity ordervo.Quantity, unitPrice sharedvo.Money) OrderLine {
	return OrderLine{productId: productId, quantity: quantity, unitPrice: unitPrice}
}

func (l OrderLine) ProductID() sharedvo.ProductId {
	return l.productId
}

func (l OrderLine) Quantity() ordervo.Quantity {
	return l.quantity
}

func (l OrderLine) UnitPrice() sharedvo.Money {
	return l.unitPrice
}

func (l OrderLine) Equals(other OrderLine) bool {
	return l.productId.Equals(other.productId) &&
		l.quantity.Equals(other.quantity) &&
		l.unitPrice.Equals(other.unitPrice)
}

type DomainEventType string

const (
	OrderConfirmedEvent DomainEventType = "OrderConfirmedEvent"
	OrderCancelledEvent DomainEventType = "OrderCancelledEvent"
)

// DomainEvent is a transient record of an aggregate transition.
type DomainEvent struct {
	Type           DomainEventType
	OrderID        string
	TotalAmount    *sharedvo.Money
	PreviousStatus OrderStatus
}

// Order is the aggregate root. Its state is private; behavior and read-only
// accessors are the only public surface.
type Order struct {
	id         sharedvo.OrderId
	customerId sharedvo.CustomerId
	lines      []OrderLine
	status     OrderStatus
	version    int
	events     []DomainEvent
}

func (o Order) ID() sharedvo.OrderId {
	return o.id
}

func (o Order) CustomerID() sharedvo.CustomerId {
	return o.customerId
}

func (o Order) Lines() []OrderLine {
	return append([]OrderLine(nil), o.lines...)
}

func (o Order) Status() OrderStatus {
	return o.status
}

func (o Order) Version() int {
	return o.version
}

func validateLines(lines []OrderLine) shared.Result[[]OrderLine, shared.DomainError] {
	if len(lines) == 0 {
		return shared.Failure[[]OrderLine, shared.DomainError](shared.NewDomainError("EMPTY_ORDER_LINES", "Order must contain at least 1 line"))
	}
	if len(lines) > 5 {
		return shared.Failure[[]OrderLine, shared.DomainError](shared.NewDomainError("TOO_MANY_ORDER_LINES", "Order cannot exceed 5 lines"))
	}
	seen := make(map[string]struct{}, len(lines))
	currency := lines[0].unitPrice.Currency()
	for _, line := range lines {
		if line.productId.Value() == "" {
			return shared.Failure[[]OrderLine, shared.DomainError](shared.NewDomainError("INVALID_PRODUCT_ID", "OrderLine contains an invalid ProductId"))
		}
		if line.quantity.Value() < 1 || line.quantity.Value() > 100 {
			return shared.Failure[[]OrderLine, shared.DomainError](shared.NewDomainError("INVALID_QUANTITY", "OrderLine contains an invalid Quantity"))
		}
		if line.unitPrice.Currency() != sharedvo.CurrencyJPY && line.unitPrice.Currency() != sharedvo.CurrencyUSD {
			return shared.Failure[[]OrderLine, shared.DomainError](shared.NewDomainError("CURRENCY_MISMATCH", "OrderLine contains an unsupported Money currency"))
		}
		if _, exists := seen[line.productId.Value()]; exists {
			return shared.Failure[[]OrderLine, shared.DomainError](shared.NewDomainError("DUPLICATE_PRODUCT", "Duplicate productId"))
		}
		seen[line.productId.Value()] = struct{}{}
		if line.unitPrice.Currency() != currency {
			return shared.Failure[[]OrderLine, shared.DomainError](shared.NewDomainError("CURRENCY_MISMATCH", "All order lines must share the same currency"))
		}
	}
	return shared.Success[[]OrderLine, shared.DomainError](append([]OrderLine(nil), lines...))
}

func isValidStatus(status OrderStatus) bool {
	switch status {
	case StatusDraft, StatusConfirmed, StatusCancelled:
		return true
	default:
		return false
	}
}

// NewOrder is the new-creation factory. It always produces a Draft order with
// version 0 and no pending events.
func NewOrder(
	id sharedvo.OrderId,
	customerId sharedvo.CustomerId,
	lines []OrderLine,
) shared.Result[Order, shared.DomainError] {
	validated := validateLines(lines)
	if !validated.Ok {
		return shared.Failure[Order, shared.DomainError](*validated.Error)
	}
	return shared.Success[Order, shared.DomainError](Order{
		id:         id,
		customerId: customerId,
		lines:      validated.Value,
		status:     StatusDraft,
		version:    0,
		events:     nil,
	})
}

// RehydrateOrder is the reconstitution factory. It accepts persisted status and
// version, validates invariants, and restores an aggregate with no pending events.
func RehydrateOrder(
	id sharedvo.OrderId,
	customerId sharedvo.CustomerId,
	lines []OrderLine,
	status OrderStatus,
	version int,
) shared.Result[Order, shared.DomainError] {
	if version < 0 {
		return shared.Failure[Order, shared.DomainError](shared.NewDomainError("INVALID_ORDER_STATE", "Order version must be non-negative"))
	}
	if !isValidStatus(status) {
		return shared.Failure[Order, shared.DomainError](shared.NewDomainError("INVALID_ORDER_STATE", "Unknown order status"))
	}
	validated := validateLines(lines)
	if !validated.Ok {
		return shared.Failure[Order, shared.DomainError](*validated.Error)
	}
	return shared.Success[Order, shared.DomainError](Order{
		id:         id,
		customerId: customerId,
		lines:      validated.Value,
		status:     status,
		version:    version,
		events:     nil,
	})
}

// Equals compares entity identity only: two orders are equal when their
// OrderId is equal, regardless of status, lines, version, or pending events.
func (o Order) Equals(other Order) bool {
	return o.id.Equals(other.id)
}

func (o Order) CanConfirm() bool {
	return o.status == StatusDraft
}

func (o Order) CanCancel() bool {
	return o.status != StatusCancelled
}

func (o Order) TotalAmount() shared.Result[sharedvo.Money, shared.DomainError] {
	if len(o.lines) == 0 {
		return shared.Failure[sharedvo.Money, shared.DomainError](shared.NewDomainError("EMPTY_ORDER_LINES", "Order must contain at least 1 line"))
	}
	total := sharedvo.ZeroMoney(o.lines[0].unitPrice.Currency())
	for _, line := range o.lines {
		subtotal := sharedvo.MultiplyMoney(line.unitPrice, line.quantity)
		if !subtotal.Ok {
			return shared.Failure[sharedvo.Money, shared.DomainError](*subtotal.Error)
		}
		sum := sharedvo.AddMoney(total, subtotal.Value)
		if !sum.Ok {
			return shared.Failure[sharedvo.Money, shared.DomainError](*sum.Error)
		}
		total = sum.Value
	}
	return shared.Success[sharedvo.Money, shared.DomainError](total)
}

func (o Order) Confirm() shared.Result[Order, shared.DomainError] {
	if !o.CanConfirm() {
		return shared.Failure[Order, shared.DomainError](shared.NewDomainError("INVALID_ORDER_STATE", "Cannot confirm order in current status"))
	}
	total := o.TotalAmount()
	if !total.Ok {
		return shared.Failure[Order, shared.DomainError](*total.Error)
	}
	totalValue := total.Value
	event := DomainEvent{
		Type:        OrderConfirmedEvent,
		OrderID:     o.id.Value(),
		TotalAmount: &totalValue,
	}
	next := Order{
		id:         o.id,
		customerId: o.customerId,
		lines:      append([]OrderLine(nil), o.lines...),
		status:     StatusConfirmed,
		version:    o.version,
		events:     append(append([]DomainEvent(nil), o.events...), event),
	}
	return shared.Success[Order, shared.DomainError](next)
}

func (o Order) Cancel() shared.Result[Order, shared.DomainError] {
	if !o.CanCancel() {
		return shared.Failure[Order, shared.DomainError](shared.NewDomainError("INVALID_ORDER_STATE", "Order is already cancelled"))
	}
	event := DomainEvent{
		Type:           OrderCancelledEvent,
		OrderID:        o.id.Value(),
		PreviousStatus: o.status,
	}
	next := Order{
		id:         o.id,
		customerId: o.customerId,
		lines:      append([]OrderLine(nil), o.lines...),
		status:     StatusCancelled,
		version:    o.version,
		events:     append(append([]DomainEvent(nil), o.events...), event),
	}
	return shared.Success[Order, shared.DomainError](next)
}

// PullEvents returns the pending events and clears them from the aggregate.
func (o *Order) PullEvents() []DomainEvent {
	pulled := append([]DomainEvent(nil), o.events...)
	o.events = nil
	return pulled
}

// ClearEvents discards any pending events without returning them.
func (o *Order) ClearEvents() {
	o.events = nil
}

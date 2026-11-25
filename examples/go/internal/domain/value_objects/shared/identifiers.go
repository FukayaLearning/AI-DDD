package sharedvo

import (
	"strings"

	"example.com/ordering-go/internal/domain/shared"
)

// OrderId is an immutable, self-validating identifier value object.
type OrderId struct {
	value string
}

func (id OrderId) Value() string {
	return id.value
}

func (id OrderId) Equals(other OrderId) bool {
	return id.value == other.value
}

func NewOrderId(raw string) shared.Result[OrderId, shared.DomainError] {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return shared.Failure[OrderId, shared.DomainError](shared.NewDomainError("INVALID_ORDER_ID", "OrderId must not be empty"))
	}
	return shared.Success[OrderId, shared.DomainError](OrderId{value: trimmed})
}

// CustomerId is an immutable, self-validating identifier value object.
type CustomerId struct {
	value string
}

func (id CustomerId) Value() string {
	return id.value
}

func (id CustomerId) Equals(other CustomerId) bool {
	return id.value == other.value
}

func NewCustomerId(raw string) shared.Result[CustomerId, shared.DomainError] {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return shared.Failure[CustomerId, shared.DomainError](shared.NewDomainError("INVALID_CUSTOMER_ID", "CustomerId must not be empty"))
	}
	return shared.Success[CustomerId, shared.DomainError](CustomerId{value: trimmed})
}

// ProductId is an immutable, self-validating identifier value object.
type ProductId struct {
	value string
}

func (id ProductId) Value() string {
	return id.value
}

func (id ProductId) Equals(other ProductId) bool {
	return id.value == other.value
}

func NewProductId(raw string) shared.Result[ProductId, shared.DomainError] {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return shared.Failure[ProductId, shared.DomainError](shared.NewDomainError("INVALID_PRODUCT_ID", "ProductId must not be empty"))
	}
	return shared.Success[ProductId, shared.DomainError](ProductId{value: trimmed})
}

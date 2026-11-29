package ordervo

import "example.com/ordering-go/internal/domain/shared"

// Quantity is an immutable, self-validating item count value object.
type Quantity struct {
	value int
}

func (q Quantity) Value() int {
	return q.value
}

func (q Quantity) Equals(other Quantity) bool {
	return q.value == other.value
}

func NewQuantity(value int) shared.Result[Quantity, shared.DomainError] {
	if value < 1 {
		return shared.Failure[Quantity, shared.DomainError](shared.NewDomainError("INVALID_QUANTITY", "Quantity must be at least 1"))
	}
	if value > 100 {
		return shared.Failure[Quantity, shared.DomainError](shared.NewDomainError("INVALID_QUANTITY", "Quantity must be at most 100"))
	}
	return shared.Success[Quantity, shared.DomainError](Quantity{value: value})
}

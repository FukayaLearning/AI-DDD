package sharedvo

import (
	"math"

	"example.com/ordering-go/internal/domain/shared"
)

type Currency string

const (
	CurrencyJPY Currency = "JPY"
	CurrencyUSD Currency = "USD"
)

// QuantityLike is the structural shape of the order Quantity value object,
// allowing shared Money arithmetic without depending on the order aggregate.
type QuantityLike interface {
	Value() int
}

// Money is an immutable, self-validating monetary value object.
type Money struct {
	amount   int64
	currency Currency
}

func (m Money) Amount() int64 {
	return m.amount
}

func (m Money) Currency() Currency {
	return m.currency
}

func (m Money) Equals(other Money) bool {
	return m.amount == other.amount && m.currency == other.currency
}

func ZeroMoney(currency Currency) Money {
	return Money{amount: 0, currency: currency}
}

func NewMoney(amount int64, currency Currency) shared.Result[Money, shared.DomainError] {
	if currency != CurrencyJPY && currency != CurrencyUSD {
		return shared.Failure[Money, shared.DomainError](shared.NewDomainError("CURRENCY_MISMATCH", "Unsupported currency"))
	}
	if amount < 0 {
		return shared.Failure[Money, shared.DomainError](shared.NewDomainError("INVALID_MONEY_AMOUNT", "Money amount must be non-negative"))
	}
	return shared.Success[Money, shared.DomainError](Money{amount: amount, currency: currency})
}

func AddMoney(left, right Money) shared.Result[Money, shared.DomainError] {
	if left.currency != right.currency {
		return shared.Failure[Money, shared.DomainError](shared.NewDomainError("CURRENCY_MISMATCH", "Cannot add Money with different currencies"))
	}
	if left.amount > math.MaxInt64-right.amount {
		return shared.Failure[Money, shared.DomainError](shared.NewDomainError("INVALID_MONEY_AMOUNT", "Money addition overflow"))
	}
	return shared.Success[Money, shared.DomainError](Money{amount: left.amount + right.amount, currency: left.currency})
}

func MultiplyMoney(m Money, quantity QuantityLike) shared.Result[Money, shared.DomainError] {
	qty := int64(quantity.Value())
	if m.amount != 0 && qty > math.MaxInt64/m.amount {
		return shared.Failure[Money, shared.DomainError](shared.NewDomainError("INVALID_MONEY_AMOUNT", "Money multiplication overflow"))
	}
	return shared.Success[Money, shared.DomainError](Money{amount: m.amount * qty, currency: m.currency})
}

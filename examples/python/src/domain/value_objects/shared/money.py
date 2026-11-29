from dataclasses import dataclass
from typing import Literal, Protocol
from src.domain.shared.errors import DomainError, domain_error
from src.domain.shared.result import Err, Ok, Result

Currency = Literal["JPY", "USD"]

VALID_CURRENCIES: tuple[Currency, ...] = ("JPY", "USD")

# Mirrors the JavaScript safe-integer range so that the four reference
# implementations share the same overflow contract.
MAX_SAFE_INTEGER = 2**53 - 1


class HasQuantityValue(Protocol):
    value: int


@dataclass(frozen=True, init=False)
class Money:
    amount: int
    currency: Currency

    def __init__(self, amount: int, currency: Currency) -> None:
        if not isinstance(amount, int) or isinstance(amount, bool):
            raise ValueError("Money amount must be a non-negative integer")
        if amount < 0:
            raise ValueError("Money amount must be a non-negative integer")
        if amount > MAX_SAFE_INTEGER:
            raise ValueError("Money amount must be a safe integer")
        if currency not in VALID_CURRENCIES:
            raise ValueError("Unsupported currency")
        object.__setattr__(self, "amount", amount)
        object.__setattr__(self, "currency", currency)

    @classmethod
    def zero(cls, currency: Currency) -> "Money":
        return cls(0, currency)

    @classmethod
    def create(cls, amount: int, currency: Currency) -> Result["Money", DomainError]:
        if currency not in VALID_CURRENCIES:
            return Err(domain_error("CURRENCY_MISMATCH", "Unsupported currency"))
        if not isinstance(amount, int) or isinstance(amount, bool):
            return Err(domain_error("INVALID_MONEY_AMOUNT", "Money amount must be an integer"))
        if amount < 0:
            return Err(domain_error("INVALID_MONEY_AMOUNT", "Money amount must be non-negative"))
        if amount > MAX_SAFE_INTEGER:
            return Err(domain_error("INVALID_MONEY_AMOUNT", "Money amount must be a safe integer"))
        return Ok(cls(amount, currency))

    def add(self, other: "Money") -> Result["Money", DomainError]:
        if self.currency != other.currency:
            return Err(domain_error("CURRENCY_MISMATCH", "Cannot add Money with different currencies"))
        total = self.amount + other.amount
        if total > MAX_SAFE_INTEGER:
            return Err(domain_error("INVALID_MONEY_AMOUNT", "Money addition overflow"))
        return Ok(Money(total, self.currency))

    def multiply(self, quantity: HasQuantityValue) -> Result["Money", DomainError]:
        product = self.amount * quantity.value
        if product > MAX_SAFE_INTEGER:
            return Err(domain_error("INVALID_MONEY_AMOUNT", "Money multiplication overflow"))
        return Ok(Money(product, self.currency))

    def equals(self, other: "Money") -> bool:
        return self.amount == other.amount and self.currency == other.currency


def create_money(amount: int, currency: Currency) -> Result[Money, DomainError]:
    return Money.create(amount, currency)


def add_money(left: Money, right: Money) -> Result[Money, DomainError]:
    return left.add(right)


def multiply_money(money: Money, quantity: HasQuantityValue) -> Result[Money, DomainError]:
    return money.multiply(quantity)

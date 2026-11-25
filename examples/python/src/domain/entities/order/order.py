from dataclasses import dataclass
from typing import Literal
from src.domain.shared.errors import DomainError, domain_error
from src.domain.shared.result import Err, Ok, Result
from src.domain.value_objects.order.quantity import Quantity
from src.domain.value_objects.shared.identifiers import CustomerId, OrderId, ProductId
from src.domain.value_objects.shared.money import Currency, Money, add_money, multiply_money

OrderStatus = Literal["Draft", "Confirmed", "Cancelled"]

VALID_STATUSES: tuple[OrderStatus, ...] = ("Draft", "Confirmed", "Cancelled")

_BUILD_TOKEN = object()


@dataclass(frozen=True)
class OrderLine:
    """An aggregate-internal Value Object: no identity of its own."""

    product_id: ProductId
    quantity: Quantity
    unit_price: Money


@dataclass(frozen=True)
class OrderConfirmedEvent:
    order_id: str
    total_amount: Money
    event_type: str = "OrderConfirmedEvent"


@dataclass(frozen=True)
class OrderCancelledEvent:
    order_id: str
    previous_status: OrderStatus
    event_type: str = "OrderCancelledEvent"


DomainEvent = OrderConfirmedEvent | OrderCancelledEvent


def _validate_lines(
    lines: tuple[OrderLine, ...],
) -> Result[tuple[OrderLine, ...], DomainError]:
    if len(lines) == 0:
        return Err(domain_error("EMPTY_ORDER_LINES", "Order must contain at least 1 line"))
    if len(lines) > 5:
        return Err(domain_error("TOO_MANY_ORDER_LINES", "Order cannot exceed 5 lines"))

    seen: set[str] = set()
    currency: Currency | None = None
    normalized: list[OrderLine] = []

    for line in lines:
        product_id = getattr(line, "product_id", None)
        quantity = getattr(line, "quantity", None)
        unit_price = getattr(line, "unit_price", None)

        if not isinstance(product_id, ProductId):
            return Err(domain_error("INVALID_PRODUCT_ID", "OrderLine contains an invalid ProductId"))
        if not isinstance(quantity, Quantity):
            return Err(domain_error("INVALID_QUANTITY", "OrderLine contains an invalid Quantity"))
        if not isinstance(unit_price, Money):
            return Err(domain_error("INVALID_MONEY_AMOUNT", "OrderLine contains an invalid Money"))
        if product_id.value in seen:
            return Err(
                domain_error("DUPLICATE_PRODUCT", f"Duplicate product_id: {product_id.value}")
            )

        seen.add(product_id.value)
        if currency is None:
            currency = unit_price.currency
        elif unit_price.currency != currency:
            return Err(
                domain_error("CURRENCY_MISMATCH", "All order lines must share the same currency")
            )

        normalized.append(OrderLine(product_id, quantity, unit_price))

    return Ok(tuple(normalized))


class Order:
    """Aggregate root. State is private; only read-only properties and behavior are public."""

    def __init__(
        self,
        token: object,
        order_id: OrderId,
        customer_id: CustomerId,
        lines: tuple[OrderLine, ...],
        status: OrderStatus,
        version: int,
        events: tuple[DomainEvent, ...],
    ) -> None:
        if token is not _BUILD_TOKEN:
            raise TypeError("Use Order.create or Order.reconstitute")
        self.__id = order_id
        self.__customer_id = customer_id
        self.__lines = lines
        self.__status = status
        self.__version = version
        self.__events = events

    @property
    def id(self) -> OrderId:
        return self.__id

    @property
    def customer_id(self) -> CustomerId:
        return self.__customer_id

    @property
    def lines(self) -> tuple[OrderLine, ...]:
        return self.__lines

    @property
    def status(self) -> OrderStatus:
        return self.__status

    @property
    def version(self) -> int:
        return self.__version

    @classmethod
    def create(
        cls,
        order_id: OrderId,
        customer_id: CustomerId,
        lines: tuple[OrderLine, ...],
    ) -> Result["Order", DomainError]:
        validated = _validate_lines(lines)
        if isinstance(validated, Err):
            return validated
        return Ok(
            cls(_BUILD_TOKEN, order_id, customer_id, validated.value, "Draft", 0, ())
        )

    @classmethod
    def reconstitute(
        cls,
        order_id: OrderId,
        customer_id: CustomerId,
        lines: tuple[OrderLine, ...],
        status: OrderStatus,
        version: int,
    ) -> Result["Order", DomainError]:
        if not isinstance(version, int) or isinstance(version, bool) or version < 0:
            return Err(
                domain_error("INVALID_ORDER_STATE", "Order version must be a non-negative integer")
            )
        if status not in VALID_STATUSES:
            return Err(domain_error("INVALID_ORDER_STATE", f"Unknown order status: {status}"))

        validated = _validate_lines(lines)
        if isinstance(validated, Err):
            return validated
        return Ok(
            cls(_BUILD_TOKEN, order_id, customer_id, validated.value, status, version, ())
        )

    def __eq__(self, other: object) -> bool:
        if not isinstance(other, Order):
            return NotImplemented
        return self.__id == other.__id

    def __hash__(self) -> int:
        return hash(self.__id)

    def can_confirm(self) -> bool:
        return self.__status == "Draft"

    def can_cancel(self) -> bool:
        return self.__status != "Cancelled"

    def total_amount(self) -> Result[Money, DomainError]:
        currency = self.__lines[0].unit_price.currency
        total = Money.zero(currency)
        for line in self.__lines:
            sub = multiply_money(line.unit_price, line.quantity)
            if isinstance(sub, Err):
                return sub
            summed = add_money(total, sub.value)
            if isinstance(summed, Err):
                return summed
            total = summed.value
        return Ok(total)

    def confirm(self) -> Result["Order", DomainError]:
        if not self.can_confirm():
            return Err(
                domain_error("INVALID_ORDER_STATE", f"Cannot confirm order in {self.__status} status")
            )
        total = self.total_amount()
        if isinstance(total, Err):
            return total
        event = OrderConfirmedEvent(order_id=self.__id.value, total_amount=total.value)
        return Ok(self._with_status("Confirmed", self.__events + (event,)))

    def cancel(self) -> Result["Order", DomainError]:
        if not self.can_cancel():
            return Err(domain_error("INVALID_ORDER_STATE", "Order is already cancelled"))
        event = OrderCancelledEvent(
            order_id=self.__id.value, previous_status=self.__status
        )
        return Ok(self._with_status("Cancelled", self.__events + (event,)))

    def pull_events(self) -> tuple[DomainEvent, ...]:
        pulled = self.__events
        self.__events = ()
        return pulled

    def clear_events(self) -> None:
        self.__events = ()

    def _with_status(
        self, status: OrderStatus, events: tuple[DomainEvent, ...]
    ) -> "Order":
        return Order(
            _BUILD_TOKEN,
            self.__id,
            self.__customer_id,
            self.__lines,
            status,
            self.__version,
            events,
        )

from dataclasses import dataclass
from src.domain.shared.errors import DomainError, domain_error
from src.domain.shared.result import Err, Ok, Result


@dataclass(frozen=True, init=False)
class OrderId:
    value: str

    def __init__(self, value: str) -> None:
        if not isinstance(value, str):
            raise ValueError("OrderId must be a string")
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("OrderId must not be empty")
        object.__setattr__(self, "value", trimmed)

    @classmethod
    def _create(cls, raw: str) -> Result["OrderId", DomainError]:
        if not isinstance(raw, str):
            return Err(domain_error("INVALID_ORDER_ID", "OrderId must not be empty"))
        trimmed = raw.strip()
        if not trimmed:
            return Err(domain_error("INVALID_ORDER_ID", "OrderId must not be empty"))
        return Ok(cls(trimmed))


@dataclass(frozen=True, init=False)
class CustomerId:
    value: str

    def __init__(self, value: str) -> None:
        if not isinstance(value, str):
            raise ValueError("CustomerId must be a string")
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("CustomerId must not be empty")
        object.__setattr__(self, "value", trimmed)

    @classmethod
    def _create(cls, raw: str) -> Result["CustomerId", DomainError]:
        if not isinstance(raw, str):
            return Err(domain_error("INVALID_CUSTOMER_ID", "CustomerId must not be empty"))
        trimmed = raw.strip()
        if not trimmed:
            return Err(domain_error("INVALID_CUSTOMER_ID", "CustomerId must not be empty"))
        return Ok(cls(trimmed))


@dataclass(frozen=True, init=False)
class ProductId:
    value: str

    def __init__(self, value: str) -> None:
        if not isinstance(value, str):
            raise ValueError("ProductId must be a string")
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("ProductId must not be empty")
        object.__setattr__(self, "value", trimmed)

    @classmethod
    def _create(cls, raw: str) -> Result["ProductId", DomainError]:
        if not isinstance(raw, str):
            return Err(domain_error("INVALID_PRODUCT_ID", "ProductId must not be empty"))
        trimmed = raw.strip()
        if not trimmed:
            return Err(domain_error("INVALID_PRODUCT_ID", "ProductId must not be empty"))
        return Ok(cls(trimmed))


def create_order_id(raw: str) -> Result[OrderId, DomainError]:
    return OrderId._create(raw)


def create_customer_id(raw: str) -> Result[CustomerId, DomainError]:
    return CustomerId._create(raw)


def create_product_id(raw: str) -> Result[ProductId, DomainError]:
    return ProductId._create(raw)

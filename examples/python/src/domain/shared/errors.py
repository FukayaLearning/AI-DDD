from dataclasses import dataclass, field
from typing import Literal, TypeAlias

DomainErrorCode: TypeAlias = Literal[
    "INVALID_ORDER_ID",
    "INVALID_CUSTOMER_ID",
    "INVALID_PRODUCT_ID",
    "INVALID_MONEY_AMOUNT",
    "CURRENCY_MISMATCH",
    "INVALID_QUANTITY",
    "EMPTY_ORDER_LINES",
    "TOO_MANY_ORDER_LINES",
    "DUPLICATE_PRODUCT",
    "INVALID_ORDER_STATE",
]

InfrastructureErrorCode: TypeAlias = Literal[
    "INSUFFICIENT_STOCK",
    "PAYMENT_DECLINED",
    "EXTERNAL_TIMEOUT",
    "REPOSITORY_ERROR",
    "ORDER_NOT_FOUND",
    "CONFLICT",
    "EVENT_PUBLISH_FAILED",
]


@dataclass(frozen=True)
class DomainError:
    """A violation of a domain invariant only."""

    code: str
    message: str
    kind: Literal["domain"] = field(default="domain", init=False)


@dataclass(frozen=True)
class InfrastructureError:
    """A persistence or external-service failure outside the domain."""

    code: str
    message: str
    kind: Literal["infrastructure"] = field(default="infrastructure", init=False)


OrderError: TypeAlias = DomainError | InfrastructureError


def domain_error(code: str, message: str) -> DomainError:
    return DomainError(code, message)


def infrastructure_error(code: str, message: str) -> InfrastructureError:
    return InfrastructureError(code, message)

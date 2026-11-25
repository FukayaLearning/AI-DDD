from dataclasses import dataclass
from src.domain.shared.errors import DomainError, domain_error
from src.domain.shared.result import Err, Ok, Result


@dataclass(frozen=True, init=False)
class Quantity:
    value: int

    def __init__(self, value: int) -> None:
        if not isinstance(value, int) or isinstance(value, bool):
            raise ValueError("Quantity must be an integer")
        if value < 1:
            raise ValueError("Quantity must be an integer between 1 and 100")
        if value > 100:
            raise ValueError("Quantity must be an integer between 1 and 100")
        object.__setattr__(self, "value", value)

    @classmethod
    def _create(cls, value: int) -> Result["Quantity", DomainError]:
        if not isinstance(value, int) or isinstance(value, bool):
            return Err(domain_error("INVALID_QUANTITY", "Quantity must be an integer"))
        if value < 1:
            return Err(domain_error("INVALID_QUANTITY", "Quantity must be at least 1"))
        if value > 100:
            return Err(domain_error("INVALID_QUANTITY", "Quantity must be at most 100"))
        return Ok(cls(value))

    def equals(self, other: "Quantity") -> bool:
        return self.value == other.value


def create_quantity(value: int) -> Result[Quantity, DomainError]:
    return Quantity._create(value)

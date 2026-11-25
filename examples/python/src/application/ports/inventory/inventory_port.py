from dataclasses import dataclass
from typing import Protocol
from src.domain.shared.errors import InfrastructureError
from src.domain.shared.result import Result
from src.domain.value_objects.shared.identifiers import OrderId


@dataclass(frozen=True)
class ReserveStockItem:
    product_id: str
    quantity: int


class InventoryPort(Protocol):
    def reserve_stock(
        self, order_id: OrderId, items: tuple[ReserveStockItem, ...]
    ) -> Result[None, InfrastructureError]: ...
    def release_stock(
        self, order_id: OrderId, items: tuple[ReserveStockItem, ...]
    ) -> Result[None, InfrastructureError]: ...

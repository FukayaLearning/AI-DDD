import json
from src.domain.shared.errors import InfrastructureError, infrastructure_error
from src.domain.entities.order.order import Order
from src.domain.shared.result import Err, Ok, Result
from src.domain.value_objects.shared.identifiers import OrderId
from src.infrastructure.drivers.kv.kv_driver import KeyValueStorageDriver
from src.infrastructure.mappers.order.order_mapper import from_order_record, to_order_record


class DriverOrderRepository:
    def __init__(self, driver: KeyValueStorageDriver) -> None:
        self._driver = driver

    def save(self, order: Order) -> Result[None, InfrastructureError]:
        raw: str | None = None
        try:
            raw = self._driver.get(order.id.value)
        except FileNotFoundError:
            raw = None
        except Exception:
            return Err(infrastructure_error("REPOSITORY_ERROR", "Failed to read order before save"))

        existing: dict | None = None
        if raw is not None:
            try:
                existing = json.loads(raw)
            except Exception:
                return Err(
                    infrastructure_error("REPOSITORY_ERROR", "Corrupted order payload in storage")
                )

        if existing is not None:
            existing_version = existing.get("version", 0)
            if existing_version != order.version:
                return Err(
                    infrastructure_error(
                        "CONFLICT",
                        f"Version conflict: expected {order.version}, found {existing_version}",
                    )
                )

        next_record = to_order_record(order)
        next_record["version"] = order.version + 1
        try:
            self._driver.put(order.id.value, json.dumps(next_record))
            return Ok(None)
        except Exception:
            return Err(infrastructure_error("REPOSITORY_ERROR", "Failed to save order to storage"))

    def find_by_id(self, order_id: OrderId) -> Result[Order, InfrastructureError]:
        try:
            raw = self._driver.get(order_id.value)
        except FileNotFoundError:
            return Err(
                infrastructure_error("ORDER_NOT_FOUND", f"Order not found: {order_id.value}")
            )
        except Exception:
            return Err(infrastructure_error("REPOSITORY_ERROR", "Failed to read order from storage"))

        try:
            parsed = json.loads(raw)
        except Exception:
            return Err(infrastructure_error("REPOSITORY_ERROR", "Corrupted order payload in storage"))

        return from_order_record(parsed)

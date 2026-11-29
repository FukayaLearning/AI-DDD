import json
from src.application.ports.inventory.inventory_port import InventoryPort, ReserveStockItem
from src.domain.shared.errors import InfrastructureError, infrastructure_error
from src.domain.shared.result import Err, Ok, Result
from src.domain.value_objects.shared.identifiers import OrderId
from src.infrastructure.drivers.http.http_driver import HttpJsonDriver, RawHttpResponse


def map_inventory_http_response(res: RawHttpResponse) -> Result[None, InfrastructureError]:
    if res.status == 200:
        return Ok(None)
    if res.status == 409:
        return Err(infrastructure_error("INSUFFICIENT_STOCK", "Requested inventory is unavailable"))
    return Err(infrastructure_error("EXTERNAL_TIMEOUT", f"Inventory service error status {res.status}"))


def map_inventory_release_response(res: RawHttpResponse) -> Result[None, InfrastructureError]:
    if res.status == 200:
        return Ok(None)
    return Err(infrastructure_error("EXTERNAL_TIMEOUT", f"Inventory release error status {res.status}"))


class InventoryGateway:
    def __init__(
        self, driver: HttpJsonDriver, endpoint_url: str, release_url: str | None = None
    ) -> None:
        self._driver = driver
        self._endpoint_url = endpoint_url
        self._release_url = release_url if release_url is not None else endpoint_url.replace("/reserve", "/release")

    def reserve_stock(
        self, order_id: OrderId, items: tuple[ReserveStockItem, ...]
    ) -> Result[None, InfrastructureError]:
        body = json.dumps(
            {
                "orderId": order_id.value,
                "items": [
                    {"productId": item.product_id, "quantity": item.quantity} for item in items
                ],
            }
        )
        try:
            res = self._driver.post_json(self._endpoint_url, body)
        except Exception:
            return Err(infrastructure_error("EXTERNAL_TIMEOUT", "Inventory service request timed out"))
        return map_inventory_http_response(res)

    def release_stock(
        self, order_id: OrderId, items: tuple[ReserveStockItem, ...]
    ) -> Result[None, InfrastructureError]:
        body = json.dumps(
            {
                "orderId": order_id.value,
                "items": [
                    {"productId": item.product_id, "quantity": item.quantity} for item in items
                ],
            }
        )
        try:
            res = self._driver.post_json(self._release_url, body)
        except Exception:
            return Err(infrastructure_error("EXTERNAL_TIMEOUT", "Inventory release request timed out"))
        return map_inventory_release_response(res)

import json
from src.application.ports.payment.payment_port import PaymentPort
from src.domain.shared.errors import InfrastructureError, infrastructure_error
from src.domain.shared.result import Err, Ok, Result
from src.domain.value_objects.shared.identifiers import OrderId
from src.domain.value_objects.shared.money import Money
from src.infrastructure.drivers.http.http_driver import HttpJsonDriver, RawHttpResponse


def map_payment_http_response(res: RawHttpResponse) -> Result[None, InfrastructureError]:
    if res.status == 200:
        return Ok(None)
    if res.status == 402:
        return Err(infrastructure_error("PAYMENT_DECLINED", "Payment gateway declined the charge"))
    return Err(infrastructure_error("EXTERNAL_TIMEOUT", f"Payment service error status {res.status}"))


def map_payment_refund_response(res: RawHttpResponse) -> Result[None, InfrastructureError]:
    if res.status == 200:
        return Ok(None)
    return Err(infrastructure_error("EXTERNAL_TIMEOUT", f"Payment refund error status {res.status}"))


class PaymentGateway:
    def __init__(
        self, driver: HttpJsonDriver, endpoint_url: str, refund_url: str | None = None
    ) -> None:
        self._driver = driver
        self._endpoint_url = endpoint_url
        self._refund_url = refund_url if refund_url is not None else endpoint_url.replace("/charge", "/refund")

    def charge(self, order_id: OrderId, amount: Money) -> Result[None, InfrastructureError]:
        body = json.dumps(
            {"orderId": order_id.value, "amount": amount.amount, "currency": amount.currency}
        )
        try:
            res = self._driver.post_json(self._endpoint_url, body)
        except Exception:
            return Err(infrastructure_error("EXTERNAL_TIMEOUT", "Payment service request timed out"))
        return map_payment_http_response(res)

    def refund(self, order_id: OrderId, amount: Money) -> Result[None, InfrastructureError]:
        body = json.dumps(
            {"orderId": order_id.value, "amount": amount.amount, "currency": amount.currency}
        )
        try:
            res = self._driver.post_json(self._refund_url, body)
        except Exception:
            return Err(infrastructure_error("EXTERNAL_TIMEOUT", "Payment refund request timed out"))
        return map_payment_refund_response(res)

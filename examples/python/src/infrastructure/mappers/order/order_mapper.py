from typing import Any
from src.domain.shared.errors import InfrastructureError, infrastructure_error
from src.domain.entities.order.order import Order, OrderLine, OrderStatus
from src.domain.shared.result import Err, Ok, Result
from src.domain.value_objects.shared.identifiers import (
    create_customer_id,
    create_order_id,
    create_product_id,
)
from src.domain.value_objects.shared.money import Currency, create_money
from src.domain.value_objects.order.quantity import create_quantity


def to_order_record(order: Order) -> dict[str, Any]:
    """Pure transformation. Transient domain events are never persisted."""
    return {
        "id": order.id.value,
        "customerId": order.customer_id.value,
        "status": order.status,
        "version": order.version,
        "lines": [
            {
                "productId": line.product_id.value,
                "quantity": line.quantity.value,
                "unitAmount": line.unit_price.amount,
                "currency": line.unit_price.currency,
            }
            for line in order.lines
        ],
    }


def from_order_record(record: dict[str, Any]) -> Result[Order, InfrastructureError]:
    id_res = create_order_id(record.get("id", ""))
    if isinstance(id_res, Err):
        return Err(infrastructure_error("REPOSITORY_ERROR", id_res.error.message))

    cust_res = create_customer_id(record.get("customerId", ""))
    if isinstance(cust_res, Err):
        return Err(infrastructure_error("REPOSITORY_ERROR", cust_res.error.message))

    lines: list[OrderLine] = []
    for item in record.get("lines", []):
        p_res = create_product_id(item.get("productId", ""))
        if isinstance(p_res, Err):
            return Err(infrastructure_error("REPOSITORY_ERROR", p_res.error.message))
        q_res = create_quantity(item.get("quantity", 0))
        if isinstance(q_res, Err):
            return Err(infrastructure_error("REPOSITORY_ERROR", q_res.error.message))
        m_res = create_money(item.get("unitAmount", 0), item.get("currency", ""))
        if isinstance(m_res, Err):
            return Err(infrastructure_error("REPOSITORY_ERROR", m_res.error.message))
        lines.append(OrderLine(p_res.value, q_res.value, m_res.value))

    version = record.get("version", 0)
    status: OrderStatus = record.get("status", "")
    order_res = Order.reconstitute(
        id_res.value, cust_res.value, tuple(lines), status, version
    )
    if isinstance(order_res, Err):
        return Err(infrastructure_error("REPOSITORY_ERROR", order_res.error.message))
    return Ok(order_res.value)

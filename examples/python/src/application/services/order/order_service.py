from typing import Protocol
from src.domain.shared.errors import OrderError
from src.domain.entities.order.order import Order, OrderLine
from src.domain.repositories.order.order_repository import OrderRepository
from src.application.ports.events.domain_event_publisher import DomainEventPublisher
from src.application.ports.inventory.inventory_port import InventoryPort, ReserveStockItem
from src.application.ports.payment.payment_port import PaymentPort
from src.application.dtos.order.order_dto import (
    OrderLineDto,
    OrderSummaryDto,
    PlaceOrderCommand,
)
from src.domain.shared.result import Err, Ok, Result
from src.domain.value_objects.shared.identifiers import (
    create_customer_id,
    create_order_id,
    create_product_id,
)
from src.domain.value_objects.shared.money import create_money
from src.domain.value_objects.order.quantity import create_quantity


class OrderUseCases(Protocol):
    # @implements REQ-ORD-001
    def place_order(self, cmd: PlaceOrderCommand) -> Result[OrderSummaryDto, OrderError]: ...
    # @implements REQ-ORD-002
    def confirm_order(self, order_id: str) -> Result[OrderSummaryDto, OrderError]: ...
    # @implements REQ-ORD-003
    def cancel_order(self, order_id: str) -> Result[OrderSummaryDto, OrderError]: ...
    def get_order(self, order_id: str) -> Result[OrderSummaryDto, OrderError]: ...


def _to_dto(order: Order) -> Result[OrderSummaryDto, OrderError]:
    total = order.total_amount()
    if isinstance(total, Err):
        return total
    return Ok(
        OrderSummaryDto(
            order_id=order.id.value,
            customer_id=order.customer_id.value,
            status=order.status,
            version=order.version,
            total=total.value,
            can_confirm=order.can_confirm(),
            can_cancel=order.can_cancel(),
            lines=tuple(
                OrderLineDto(
                    product_id=line.product_id.value,
                    quantity=line.quantity.value,
                    unit_price=line.unit_price,
                )
                for line in order.lines
            ),
        )
    )


def _reserve_items(lines: tuple[OrderLine, ...]) -> tuple[ReserveStockItem, ...]:
    return tuple(
        ReserveStockItem(product_id=line.product_id.value, quantity=line.quantity.value)
        for line in lines
    )


class OrderApplicationService:
    def __init__(
        self,
        orders: OrderRepository,
        inventory: InventoryPort,
        payment: PaymentPort,
        events: DomainEventPublisher,
    ) -> None:
        self._orders = orders
        self._inventory = inventory
        self._payment = payment
        self._events = events

    # @implements REQ-ORD-001
    def place_order(self, cmd: PlaceOrderCommand) -> Result[OrderSummaryDto, OrderError]:
        id_res = create_order_id(cmd.order_id)
        if isinstance(id_res, Err):
            return id_res

        cust_res = create_customer_id(cmd.customer_id)
        if isinstance(cust_res, Err):
            return cust_res

        built_lines: list[OrderLine] = []
        for item in cmd.lines:
            prod_res = create_product_id(item.product_id)
            if isinstance(prod_res, Err):
                return prod_res
            qty_res = create_quantity(item.quantity)
            if isinstance(qty_res, Err):
                return qty_res
            money_res = create_money(item.unit_amount, item.currency)
            if isinstance(money_res, Err):
                return money_res
            built_lines.append(OrderLine(prod_res.value, qty_res.value, money_res.value))

        order_res = Order.create(id_res.value, cust_res.value, tuple(built_lines))
        if isinstance(order_res, Err):
            return order_res

        order = order_res.value
        save_res = self._orders.save(order)
        if isinstance(save_res, Err):
            return save_res

        publish_res = self._events.publish(order.pull_events())
        if isinstance(publish_res, Err):
            return publish_res

        return _to_dto(order)

    # @implements REQ-ORD-002
    def confirm_order(self, raw_order_id: str) -> Result[OrderSummaryDto, OrderError]:
        id_res = create_order_id(raw_order_id)
        if isinstance(id_res, Err):
            return id_res

        found_res = self._orders.find_by_id(id_res.value)
        if isinstance(found_res, Err):
            return found_res

        found = found_res.value
        total_res = found.total_amount()
        if isinstance(total_res, Err):
            return total_res

        confirmed_res = found.confirm()
        if isinstance(confirmed_res, Err):
            return confirmed_res
        confirmed = confirmed_res.value

        items = _reserve_items(confirmed.lines)
        stock_res = self._inventory.reserve_stock(confirmed.id, items)
        if isinstance(stock_res, Err):
            return stock_res

        pay_res = self._payment.charge(confirmed.id, total_res.value)
        if isinstance(pay_res, Err):
            release_res = self._inventory.release_stock(confirmed.id, items)
            if isinstance(release_res, Err):
                return release_res
            return pay_res

        save_res = self._orders.save(confirmed)
        if isinstance(save_res, Err):
            refund_res = self._payment.refund(confirmed.id, total_res.value)
            if isinstance(refund_res, Err):
                return refund_res
            return save_res

        publish_res = self._events.publish(confirmed.pull_events())
        if isinstance(publish_res, Err):
            return publish_res

        return _to_dto(confirmed)

    # @implements REQ-ORD-003
    def cancel_order(self, raw_order_id: str) -> Result[OrderSummaryDto, OrderError]:
        id_res = create_order_id(raw_order_id)
        if isinstance(id_res, Err):
            return id_res

        found_res = self._orders.find_by_id(id_res.value)
        if isinstance(found_res, Err):
            return found_res

        found = found_res.value
        cancelled_res = found.cancel()
        if isinstance(cancelled_res, Err):
            return cancelled_res
        cancelled = cancelled_res.value

        if found.status == "Confirmed":
            total_res = found.total_amount()
            if isinstance(total_res, Err):
                return total_res

            items = _reserve_items(found.lines)
            release_res = self._inventory.release_stock(found.id, items)
            if isinstance(release_res, Err):
                return release_res

            refund_res = self._payment.refund(found.id, total_res.value)
            if isinstance(refund_res, Err):
                return refund_res

        save_res = self._orders.save(cancelled)
        if isinstance(save_res, Err):
            return save_res

        publish_res = self._events.publish(cancelled.pull_events())
        if isinstance(publish_res, Err):
            return publish_res

        return _to_dto(cancelled)

    def get_order(self, raw_order_id: str) -> Result[OrderSummaryDto, OrderError]:
        id_res = create_order_id(raw_order_id)
        if isinstance(id_res, Err):
            return id_res

        found_res = self._orders.find_by_id(id_res.value)
        if isinstance(found_res, Err):
            return found_res

        return _to_dto(found_res.value)

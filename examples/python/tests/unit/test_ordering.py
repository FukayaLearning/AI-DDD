import io
import json
import pathlib
import subprocess
import unittest
import urllib.error
import urllib.parse
import urllib.request
from contextlib import redirect_stdout
from types import SimpleNamespace

from src.application.dtos.order.order_dto import (
    OrderLineDto,
    OrderSummaryDto,
    PlaceOrderCommand,
    PlaceOrderLineInput,
)
from src.application.services.order.order_service import OrderApplicationService
from src.domain.entities.order.order import (
    Order,
    OrderCancelledEvent,
    OrderConfirmedEvent,
    OrderLine,
)
from src.domain.shared.errors import DomainError, InfrastructureError, domain_error, infrastructure_error
from src.domain.shared.result import Err, Ok
from src.domain.value_objects.order.quantity import Quantity, create_quantity
from src.domain.value_objects.shared.identifiers import (
    CustomerId,
    OrderId,
    ProductId,
    create_customer_id,
    create_order_id,
    create_product_id,
)
from src.domain.value_objects.shared.money import (
    MAX_SAFE_INTEGER,
    Money,
    add_money,
    create_money,
    multiply_money,
)
from src.infrastructure.drivers.http.http_driver import RawHttpResponse
from src.infrastructure.gateways.events.logging_event_publisher import LoggingEventPublisher
from src.infrastructure.gateways.inventory.inventory_gateway import InventoryGateway
from src.infrastructure.gateways.payment.payment_gateway import PaymentGateway
from src.infrastructure.mappers.order.order_mapper import from_order_record, to_order_record
from src.infrastructure.repositories.order.driver_order_repository import DriverOrderRepository
from src.presentation.controllers.order.order_controller import dispatch_request, run_order_web_server
from src.presentation.i18n.en import MESSAGES as EN_MESSAGES
from src.presentation.i18n.ja import MESSAGES as JA_MESSAGES
from src.presentation.views.order.order_view import localize_error

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent


def line(product_id="P1", quantity=2, unit_amount=500, currency="JPY") -> OrderLine:
    return OrderLine(
        create_product_id(product_id).value,
        create_quantity(quantity).value,
        create_money(unit_amount, currency).value,
    )


def draft(order_id="ORD-1", customer_id="CUST-1", lines=None) -> Order:
    selected = lines if lines is not None else (line(),)
    return Order.create(
        create_order_id(order_id).value,
        create_customer_id(customer_id).value,
        tuple(selected),
    ).value


class InMemoryRepo:
    def __init__(self, fail_save: bool = False, fail_find: bool = False) -> None:
        self.data: dict[str, Order] = {}
        self.fail_save = fail_save
        self.fail_find = fail_find

    def save(self, order: Order):
        if self.fail_save:
            return Err(infrastructure_error("REPOSITORY_ERROR", "db down"))
        self.data[order.id.value] = order
        return Ok(None)

    def find_by_id(self, order_id):
        if self.fail_find:
            return Err(infrastructure_error("REPOSITORY_ERROR", "db down"))
        found = self.data.get(order_id.value)
        if found is None:
            return Err(infrastructure_error("ORDER_NOT_FOUND", "not found"))
        return Ok(found)


class FlakyRepo(InMemoryRepo):
    def __init__(self, fail_after: int) -> None:
        super().__init__()
        self.fail_after = fail_after
        self.save_calls = 0

    def save(self, order: Order):
        self.save_calls += 1
        if self.save_calls > self.fail_after:
            return Err(infrastructure_error("REPOSITORY_ERROR", "db down"))
        return super().save(order)


class InventoryMock:
    def __init__(self, fail_reserve: bool = False, fail_release: bool = False) -> None:
        self.fail_reserve = fail_reserve
        self.fail_release = fail_release
        self.reserved: list[tuple[str, tuple]] = []
        self.released: list[tuple[str, tuple]] = []

    def reserve_stock(self, order_id, items):
        self.reserved.append((order_id.value, items))
        if self.fail_reserve:
            return Err(infrastructure_error("INSUFFICIENT_STOCK", "no stock"))
        return Ok(None)

    def release_stock(self, order_id, items):
        self.released.append((order_id.value, items))
        if self.fail_release:
            return Err(infrastructure_error("EXTERNAL_TIMEOUT", "release failed"))
        return Ok(None)


class PaymentMock:
    def __init__(self, fail_charge: bool = False, fail_refund: bool = False) -> None:
        self.fail_charge = fail_charge
        self.fail_refund = fail_refund
        self.charged: list[tuple[str, Money]] = []
        self.refunded: list[tuple[str, Money]] = []

    def charge(self, order_id, amount):
        self.charged.append((order_id.value, amount))
        if self.fail_charge:
            return Err(infrastructure_error("PAYMENT_DECLINED", "declined"))
        return Ok(None)

    def refund(self, order_id, amount):
        self.refunded.append((order_id.value, amount))
        if self.fail_refund:
            return Err(infrastructure_error("EXTERNAL_TIMEOUT", "refund failed"))
        return Ok(None)


class RecordingPublisher:
    def __init__(self, fail: bool = False, fail_on_events: bool = False) -> None:
        self.fail = fail
        self.fail_on_events = fail_on_events
        self.published: list = []

    def publish(self, events):
        if self.fail or (self.fail_on_events and events):
            return Err(infrastructure_error("EVENT_PUBLISH_FAILED", "bus down"))
        self.published.extend(events)
        return Ok(None)


def make_service(repo=None, inventory=None, payment=None, events=None) -> OrderApplicationService:
    return OrderApplicationService(
        repo if repo is not None else InMemoryRepo(),
        inventory if inventory is not None else InventoryMock(),
        payment if payment is not None else PaymentMock(),
        events if events is not None else RecordingPublisher(),
    )


VALID_CMD = PlaceOrderCommand(
    order_id="ORD-1",
    customer_id="CUST-1",
    lines=(PlaceOrderLineInput(product_id="P1", quantity=2, unit_amount=500, currency="JPY"),),
)


class MemoryKv:
    def __init__(self, initial=None) -> None:
        self.data: dict[str, str] = dict(initial or {})

    def put(self, key: str, value: str) -> None:
        self.data[key] = value

    def get(self, key: str) -> str:
        if key not in self.data:
            raise FileNotFoundError(key)
        return self.data[key]


class BrokenKv:
    def put(self, key: str, value: str) -> None:
        raise OSError("disk full")

    def get(self, key: str) -> str:
        raise OSError("disk io")


class CorruptKv:
    def put(self, key: str, value: str) -> None:
        pass

    def get(self, key: str) -> str:
        return "{bad-json"


class NewKeyPutFailKv:
    def put(self, key: str, value: str) -> None:
        raise OSError("disk full")

    def get(self, key: str) -> str:
        raise FileNotFoundError(key)


class MockHttp:
    def __init__(self, status: int, fail: bool = False) -> None:
        self.status = status
        self.fail = fail

    def post_json(self, url: str, body: str) -> RawHttpResponse:
        if self.fail:
            raise TimeoutError("timeout")
        return RawHttpResponse(self.status, "{}")


class MockUseCases:
    def __init__(self) -> None:
        self.place_res = Ok(None)
        self.confirm_res = Ok(None)
        self.cancel_res = Ok(None)
        self.get_res = Ok(None)

    def place_order(self, cmd):
        return self.place_res

    def confirm_order(self, order_id):
        return self.confirm_res

    def cancel_order(self, order_id):
        return self.cancel_res

    def get_order(self, order_id):
        return self.get_res


class CapturingUseCases:
    def __init__(self) -> None:
        self.last_cmd = None
        self.result = Ok(None)

    def place_order(self, cmd):
        self.last_cmd = cmd
        return self.result

    def confirm_order(self, order_id):
        return self.result

    def cancel_order(self, order_id):
        return self.result

    def get_order(self, order_id):
        return self.result


def sample_dto(status="Draft", can_confirm=True, can_cancel=True, total=2400, lines=None) -> OrderSummaryDto:
    return OrderSummaryDto(
        order_id="ORD-WEB-1",
        customer_id="CUST-9",
        status=status,
        version=0,
        total=create_money(total, "JPY").value,
        can_confirm=can_confirm,
        can_cancel=can_cancel,
        lines=lines
        or (OrderLineDto("BOOK-A", 2, create_money(1200, "JPY").value),),
    )


class TestPythonOrderingDDD(unittest.TestCase):
    # ---------------- Domain value objects ----------------

    def test_ut_ord_001_order_id(self) -> None:
        """UT-ORD-001"""
        self.assertIsInstance(create_order_id(" "), Err)
        self.assertIsInstance(create_order_id(123), Err)  # type: ignore[arg-type]
        ok = create_order_id(" ORD-1 ")
        self.assertIsInstance(ok, Ok)
        self.assertEqual(ok.value.value, "ORD-1")
        self.assertEqual(ok.value, create_order_id("ORD-1").value)
        with self.assertRaises(ValueError):
            OrderId("")
        with self.assertRaises(ValueError):
            OrderId(123)  # type: ignore[arg-type]

    def test_ut_ord_002_customer_id(self) -> None:
        """UT-ORD-002"""
        self.assertIsInstance(create_customer_id(" "), Err)
        self.assertIsInstance(create_customer_id(None), Err)  # type: ignore[arg-type]
        ok = create_customer_id(" CUST-1 ")
        self.assertIsInstance(ok, Ok)
        self.assertEqual(ok.value.value, "CUST-1")
        self.assertEqual(ok.value, CustomerId("CUST-1"))
        with self.assertRaises(ValueError):
            CustomerId("")

    def test_ut_ord_003_product_id(self) -> None:
        """UT-ORD-003"""
        self.assertIsInstance(create_product_id(""), Err)
        self.assertIsInstance(create_product_id(7), Err)  # type: ignore[arg-type]
        ok = create_product_id(" PROD-1 ")
        self.assertIsInstance(ok, Ok)
        self.assertEqual(ok.value.value, "PROD-1")
        self.assertEqual(ok.value, ProductId("PROD-1"))
        with self.assertRaises(ValueError):
            ProductId("")

    def test_ut_ord_004_quantity(self) -> None:
        """UT-ORD-004"""
        self.assertIsInstance(create_quantity(1.5), Err)  # type: ignore[arg-type]
        self.assertIsInstance(create_quantity(True), Err)  # type: ignore[arg-type]
        self.assertIsInstance(create_quantity(0), Err)
        self.assertIsInstance(create_quantity(101), Err)
        self.assertIsInstance(create_quantity(1), Ok)
        self.assertIsInstance(create_quantity(100), Ok)
        with self.assertRaises(ValueError):
            Quantity(0)
        with self.assertRaises(ValueError):
            Quantity(101)
        with self.assertRaises(ValueError):
            Quantity(True)  # type: ignore[arg-type]

    def test_ut_ord_005_money(self) -> None:
        """UT-ORD-005"""
        self.assertIsInstance(create_money(10.5, "JPY"), Err)  # type: ignore[arg-type]
        self.assertIsInstance(create_money(True, "JPY"), Err)  # type: ignore[arg-type]
        self.assertIsInstance(create_money(-1, "JPY"), Err)
        self.assertIsInstance(create_money(MAX_SAFE_INTEGER + 1, "JPY"), Err)
        self.assertIsInstance(create_money(0, "JPY"), Ok)
        self.assertIsInstance(create_money(MAX_SAFE_INTEGER, "JPY"), Ok)
        self.assertIsInstance(create_money(5, "USD"), Ok)
        self.assertIsInstance(create_money(5, "EUR"), Err)
        with self.assertRaises(ValueError):
            Money(-1, "JPY")
        with self.assertRaises(ValueError):
            Money(1, "EUR")  # type: ignore[arg-type]
        with self.assertRaises(ValueError):
            Money(True, "JPY")  # type: ignore[arg-type]
        with self.assertRaises(ValueError):
            Money(MAX_SAFE_INTEGER + 1, "JPY")

    def test_ut_ord_006_money_arithmetic(self) -> None:
        """UT-ORD-006"""
        jpy = create_money(500, "JPY").value
        usd = create_money(5, "USD").value
        qty2 = create_quantity(2).value
        sub = multiply_money(jpy, qty2)
        self.assertIsInstance(sub, Ok)
        self.assertEqual(sub.value.amount, 1000)
        self.assertIsInstance(add_money(jpy, usd), Err)
        summed = add_money(jpy, sub.value)
        self.assertIsInstance(summed, Ok)
        self.assertEqual(summed.value.amount, 1500)
        self.assertTrue(jpy.equals(Money(500, "JPY")))
        self.assertFalse(jpy.equals(usd))

    # ---------------- Domain aggregate ----------------

    def test_ut_ord_007_empty_lines(self) -> None:
        """UT-ORD-007"""
        result = Order.create(create_order_id("ORD-1").value, create_customer_id("C1").value, ())
        self.assertEqual(result.error.code, "EMPTY_ORDER_LINES")

    def test_ut_ord_008_too_many_lines(self) -> None:
        """UT-ORD-008"""
        lines = tuple(line(f"P{i}") for i in range(1, 7))
        result = Order.create(create_order_id("ORD-1").value, create_customer_id("C1").value, lines)
        self.assertEqual(result.error.code, "TOO_MANY_ORDER_LINES")

    def test_ut_ord_009_duplicate_product(self) -> None:
        """UT-ORD-009"""
        result = Order.create(
            create_order_id("ORD-1").value,
            create_customer_id("C1").value,
            (line("P1"), line("P1")),
        )
        self.assertEqual(result.error.code, "DUPLICATE_PRODUCT")

    def test_ut_ord_010_currency_mismatch(self) -> None:
        """UT-ORD-010"""
        result = Order.create(
            create_order_id("ORD-1").value,
            create_customer_id("C1").value,
            (line("P1", 2, 500, "JPY"), line("P2", 2, 5, "USD")),
        )
        self.assertEqual(result.error.code, "CURRENCY_MISMATCH")

    def test_ut_ord_011_valid_order_total(self) -> None:
        """UT-ORD-011"""
        order = draft()
        total = order.total_amount()
        self.assertIsInstance(total, Ok)
        self.assertEqual(total.value.amount, 1000)
        two = draft(lines=(line("P1", 2, 500), line("P2", 3, 200)))
        self.assertEqual(two.total_amount().value.amount, 1600)

    def test_ut_ord_012_confirm_transition(self) -> None:
        """UT-ORD-012"""
        order = draft()
        confirmed_res = order.confirm()
        self.assertIsInstance(confirmed_res, Ok)
        confirmed = confirmed_res.value
        self.assertEqual(confirmed.status, "Confirmed")
        self.assertFalse(confirmed.can_confirm())
        self.assertTrue(confirmed.can_cancel())
        events = confirmed.pull_events()
        self.assertEqual(len(events), 1)
        self.assertIsInstance(events[0], OrderConfirmedEvent)
        self.assertEqual(confirmed.confirm().error.code, "INVALID_ORDER_STATE")

    def test_ut_ord_013_cancel_transition(self) -> None:
        """UT-ORD-013"""
        confirmed = draft().confirm().value
        confirmed.clear_events()
        cancelled_res = confirmed.cancel()
        self.assertIsInstance(cancelled_res, Ok)
        cancelled = cancelled_res.value
        self.assertEqual(cancelled.status, "Cancelled")
        self.assertFalse(cancelled.can_confirm())
        self.assertFalse(cancelled.can_cancel())
        events = cancelled.pull_events()
        self.assertEqual(len(events), 1)
        self.assertIsInstance(events[0], OrderCancelledEvent)
        self.assertEqual(cancelled.cancel().error.code, "INVALID_ORDER_STATE")

    def test_ut_ord_032_direct_invalid_construction(self) -> None:
        """UT-ORD-032"""
        for factory in (
            lambda: OrderId(""),
            lambda: CustomerId(""),
            lambda: ProductId(""),
            lambda: OrderId(123),
            lambda: CustomerId(123),
            lambda: ProductId(123),
            lambda: Quantity(0),
            lambda: Quantity(101),
            lambda: Quantity("1"),
            lambda: Money(-1, "JPY"),
            lambda: Money(1, "EUR"),
            lambda: Money("10", "JPY"),
        ):
            with self.assertRaises(ValueError):
                factory()

    def test_ut_ord_033_create_reconstitute(self) -> None:
        """UT-ORD-033"""
        oid = create_order_id("ORD-1").value
        cid = create_customer_id("CUST-1").value
        lines = (line("P1"),)
        created = Order.create(oid, cid, lines)
        self.assertIsInstance(created, Ok)
        self.assertEqual(created.value.status, "Draft")
        self.assertEqual(created.value.version, 0)
        self.assertEqual(created.value.pull_events(), ())

        confirmed = Order.reconstitute(oid, cid, lines, "Confirmed", 1)
        self.assertIsInstance(confirmed, Ok)
        self.assertEqual(confirmed.value.status, "Confirmed")
        self.assertEqual(confirmed.value.version, 1)
        self.assertEqual(confirmed.value.pull_events(), ())

        self.assertEqual(Order.reconstitute(oid, cid, (), "Draft", 0).error.code, "EMPTY_ORDER_LINES")
        self.assertEqual(Order.reconstitute(oid, cid, lines, "Draft", -1).error.code, "INVALID_ORDER_STATE")
        self.assertEqual(Order.reconstitute(oid, cid, lines, "Draft", "1").error.code, "INVALID_ORDER_STATE")  # type: ignore[arg-type]
        self.assertEqual(Order.reconstitute(oid, cid, lines, "Draft", True).error.code, "INVALID_ORDER_STATE")  # type: ignore[arg-type]
        self.assertEqual(Order.reconstitute(oid, cid, lines, "Unknown", 0).error.code, "INVALID_ORDER_STATE")  # type: ignore[arg-type]
        with self.assertRaises(TypeError):
            Order(None, oid, cid, lines, "Draft", 0, ())

    def test_ut_ord_034_entity_identity(self) -> None:
        """UT-ORD-034"""
        same_draft = draft("ORD-SAME")
        same_confirmed = Order.reconstitute(
            create_order_id("ORD-SAME").value,
            create_customer_id("CUST-1").value,
            (line("P1"),),
            "Confirmed",
            1,
        ).value
        other = draft("ORD-OTHER")
        self.assertEqual(same_draft, same_confirmed)
        self.assertEqual(hash(same_draft), hash(same_confirmed))
        self.assertNotEqual(same_draft, other)
        self.assertFalse(same_draft == "not-an-order")

    def test_ut_ord_035_event_lifecycle(self) -> None:
        """UT-ORD-035"""
        confirmed = draft().confirm().value
        self.assertEqual(len(confirmed.pull_events()), 1)
        self.assertEqual(len(confirmed.pull_events()), 0)
        confirmed.clear_events()
        self.assertEqual(len(confirmed.pull_events()), 0)

    def test_ut_ord_036_transition_predicates(self) -> None:
        """UT-ORD-036"""
        draft_order = draft()
        self.assertTrue(draft_order.can_confirm())
        self.assertTrue(draft_order.can_cancel())
        confirmed = draft_order.confirm().value
        self.assertFalse(confirmed.can_confirm())
        self.assertTrue(confirmed.can_cancel())
        cancelled = confirmed.cancel().value
        self.assertFalse(cancelled.can_confirm())
        self.assertFalse(cancelled.can_cancel())

    def test_ut_ord_037_forged_product(self) -> None:
        """UT-ORD-037"""
        forged = SimpleNamespace(
            product_id="P1",
            quantity=create_quantity(1).value,
            unit_price=create_money(100, "JPY").value,
        )
        result = Order.create(
            create_order_id("ORD-1").value, create_customer_id("C1").value, (forged,)
        )
        self.assertEqual(result.error.code, "INVALID_PRODUCT_ID")

    def test_ut_ord_038_money_overflow(self) -> None:
        """UT-ORD-038"""
        maximum = create_money(MAX_SAFE_INTEGER, "JPY").value
        self.assertEqual(maximum.add(Money(1, "JPY")).error.code, "INVALID_MONEY_AMOUNT")
        self.assertEqual(maximum.multiply(create_quantity(2).value).error.code, "INVALID_MONEY_AMOUNT")

    def test_ut_ord_039_forged_quantity_money(self) -> None:
        """UT-ORD-039"""
        oid = create_order_id("ORD-1").value
        cid = create_customer_id("C1").value
        good_product = create_product_id("P1").value
        good_money = create_money(100, "JPY").value
        bad_quantity = SimpleNamespace(product_id=good_product, quantity=1, unit_price=good_money)
        bad_money = SimpleNamespace(
            product_id=good_product,
            quantity=create_quantity(1).value,
            unit_price={"amount": 1, "currency": "JPY"},
        )
        self.assertEqual(Order.create(oid, cid, (bad_quantity,)).error.code, "INVALID_QUANTITY")
        self.assertEqual(Order.create(oid, cid, (bad_money,)).error.code, "INVALID_MONEY_AMOUNT")

    def test_ut_ord_052_total_add_overflow(self) -> None:
        """UT-ORD-052"""
        half = MAX_SAFE_INTEGER // 2 + 1
        order = Order.create(
            create_order_id("ORD-SUM").value,
            create_customer_id("CUST-1").value,
            (line("P1", 1, half), line("P2", 1, half)),
        ).value
        self.assertEqual(order.total_amount().error.code, "INVALID_MONEY_AMOUNT")

    def test_ut_ord_053_value_object_equality(self) -> None:
        """UT-ORD-053"""
        self.assertEqual(create_order_id("A").value, create_order_id("A").value)
        self.assertNotEqual(create_order_id("A").value, create_order_id("B").value)
        self.assertEqual(create_customer_id("A").value, create_customer_id("A").value)
        self.assertEqual(create_product_id("A").value, create_product_id("A").value)
        self.assertEqual(create_quantity(1).value, create_quantity(1).value)
        self.assertNotEqual(create_quantity(1).value, create_quantity(2).value)
        self.assertEqual(create_money(1, "JPY").value, create_money(1, "JPY").value)
        self.assertNotEqual(create_money(1, "JPY").value, create_money(1, "USD").value)

    def test_ut_ord_054_create_money(self) -> None:
        """UT-ORD-054"""
        self.assertIsInstance(create_money(10, "JPY"), Ok)
        self.assertEqual(create_money(-1, "JPY").error.code, "INVALID_MONEY_AMOUNT")
        self.assertEqual(create_money(MAX_SAFE_INTEGER + 1, "JPY").error.code, "INVALID_MONEY_AMOUNT")

    def test_ut_ord_063_confirm_overflow(self) -> None:
        """UT-ORD-063"""
        half = MAX_SAFE_INTEGER // 2 + 1
        order = Order.create(
            create_order_id("ORD-CONFIRM-OVERFLOW").value,
            create_customer_id("CUST-1").value,
            (line("P1", 1, half), line("P2", 1, half)),
        ).value
        self.assertEqual(order.confirm().error.code, "INVALID_MONEY_AMOUNT")

    def test_ut_ord_069_total_multiply_overflow(self) -> None:
        """UT-ORD-069"""
        order = Order.create(
            create_order_id("ORD-MUL-OVERFLOW").value,
            create_customer_id("CUST-1").value,
            (line("P1", 2, MAX_SAFE_INTEGER),),
        ).value
        self.assertEqual(order.total_amount().error.code, "INVALID_MONEY_AMOUNT")

    # ---------------- Application ----------------

    def test_ut_ord_021_place_valid(self) -> None:
        """UT-ORD-021"""
        events = RecordingPublisher()
        svc = make_service(events=events)
        placed = svc.place_order(VALID_CMD)
        self.assertIsInstance(placed, Ok)
        dto = placed.value
        self.assertEqual(dto.status, "Draft")
        self.assertEqual(dto.version, 0)
        self.assertEqual(dto.total.amount, 1000)
        self.assertTrue(dto.can_confirm)
        self.assertTrue(dto.can_cancel)
        self.assertEqual(events.published, [])

    def test_ut_ord_022_place_invalid(self) -> None:
        """UT-ORD-022"""
        svc = make_service()
        cases = [
            (PlaceOrderCommand("", "C1", ()), "INVALID_ORDER_ID"),
            (PlaceOrderCommand("O1", "", ()), "INVALID_CUSTOMER_ID"),
            (
                PlaceOrderCommand("O1", "C1", (PlaceOrderLineInput("", 1, 10, "JPY"),)),
                "INVALID_PRODUCT_ID",
            ),
            (
                PlaceOrderCommand("O1", "C1", (PlaceOrderLineInput("P1", 0, 10, "JPY"),)),
                "INVALID_QUANTITY",
            ),
            (
                PlaceOrderCommand("O1", "C1", (PlaceOrderLineInput("P1", 1, -1, "JPY"),)),
                "INVALID_MONEY_AMOUNT",
            ),
            (
                PlaceOrderCommand("O1", "C1", (PlaceOrderLineInput("P1", 1, 10, "EUR"),)),
                "CURRENCY_MISMATCH",
            ),
            (PlaceOrderCommand("O1", "C1", ()), "EMPTY_ORDER_LINES"),
        ]
        for cmd, code in cases:
            with self.subTest(code=code):
                self.assertEqual(svc.place_order(cmd).error.code, code)

    def test_ut_ord_023_place_repo_error(self) -> None:
        """UT-ORD-023"""
        svc = make_service(repo=InMemoryRepo(fail_save=True))
        self.assertEqual(svc.place_order(VALID_CMD).error.code, "REPOSITORY_ERROR")

    def test_ut_ord_024_get_order(self) -> None:
        """UT-ORD-024"""
        repo = InMemoryRepo()
        svc = make_service(repo=repo)
        self.assertIsInstance(svc.place_order(VALID_CMD), Ok)
        self.assertEqual(svc.get_order("").error.code, "INVALID_ORDER_ID")
        self.assertEqual(svc.get_order("NO-SUCH").error.code, "ORDER_NOT_FOUND")
        self.assertEqual(svc.get_order("ORD-1").value.order_id, "ORD-1")

        huge = Order.reconstitute(
            create_order_id("ORD-HUGE").value,
            create_customer_id("CUST-1").value,
            (line("P1", 2, MAX_SAFE_INTEGER),),
            "Draft",
            0,
        ).value
        repo.data["ORD-HUGE"] = huge
        self.assertEqual(svc.get_order("ORD-HUGE").error.code, "INVALID_MONEY_AMOUNT")

    def test_ut_ord_025_confirm_success(self) -> None:
        """UT-ORD-025"""
        repo = InMemoryRepo()
        events = RecordingPublisher()
        svc = make_service(repo=repo, events=events)
        self.assertIsInstance(svc.place_order(VALID_CMD), Ok)
        confirmed = svc.confirm_order("ORD-1")
        self.assertIsInstance(confirmed, Ok)
        self.assertEqual(confirmed.value.status, "Confirmed")
        self.assertFalse(confirmed.value.can_confirm)
        self.assertEqual(len(events.published), 1)
        self.assertIsInstance(events.published[0], OrderConfirmedEvent)

    def test_ut_ord_026_confirm_invalid(self) -> None:
        """UT-ORD-026"""
        repo = InMemoryRepo()
        svc = make_service(repo=repo)
        self.assertEqual(svc.confirm_order("").error.code, "INVALID_ORDER_ID")
        self.assertEqual(svc.confirm_order("NO-SUCH").error.code, "ORDER_NOT_FOUND")
        self.assertIsInstance(svc.place_order(VALID_CMD), Ok)
        self.assertIsInstance(svc.confirm_order("ORD-1"), Ok)
        self.assertEqual(svc.confirm_order("ORD-1").error.code, "INVALID_ORDER_STATE")

        self.assertIsInstance(svc.place_order(PlaceOrderCommand("ORD-2", "C1", VALID_CMD.lines)), Ok)
        self.assertIsInstance(svc.cancel_order("ORD-2"), Ok)
        self.assertEqual(svc.confirm_order("ORD-2").error.code, "INVALID_ORDER_STATE")

    def test_ut_ord_040_confirm_compensates_payment(self) -> None:
        """UT-ORD-040"""
        repo = InMemoryRepo()
        inventory = InventoryMock()
        svc = make_service(repo=repo, inventory=inventory, payment=PaymentMock(fail_charge=True))
        self.assertIsInstance(svc.place_order(VALID_CMD), Ok)
        result = svc.confirm_order("ORD-1")
        self.assertEqual(result.error.code, "PAYMENT_DECLINED")
        self.assertEqual(repo.find_by_id(create_order_id("ORD-1").value).value.status, "Draft")
        self.assertEqual(len(inventory.released), 1)
        self.assertEqual(inventory.released[0][0], "ORD-1")

    def test_ut_ord_041_confirm_refunds_on_save_failure(self) -> None:
        """UT-ORD-041"""
        repo = FlakyRepo(fail_after=1)
        payment = PaymentMock()
        svc = make_service(repo=repo, payment=payment)
        self.assertIsInstance(svc.place_order(VALID_CMD), Ok)
        result = svc.confirm_order("ORD-1")
        self.assertEqual(result.error.code, "REPOSITORY_ERROR")
        self.assertEqual(len(payment.refunded), 1)
        self.assertEqual(payment.refunded[0][0], "ORD-1")

    def test_ut_ord_042_confirm_publish_failure(self) -> None:
        """UT-ORD-042"""
        repo = InMemoryRepo()
        svc = make_service(repo=repo, events=RecordingPublisher(fail_on_events=True))
        self.assertIsInstance(svc.place_order(VALID_CMD), Ok)
        self.assertEqual(svc.confirm_order("ORD-1").error.code, "EVENT_PUBLISH_FAILED")

    def test_ut_ord_043_cancel_draft_and_confirmed(self) -> None:
        """UT-ORD-043"""
        repo = InMemoryRepo()
        inventory = InventoryMock()
        payment = PaymentMock()
        svc = make_service(repo=repo, inventory=inventory, payment=payment)
        self.assertIsInstance(svc.place_order(VALID_CMD), Ok)
        draft_cancel = svc.cancel_order("ORD-1")
        self.assertIsInstance(draft_cancel, Ok)
        self.assertEqual(draft_cancel.value.status, "Cancelled")

        self.assertIsInstance(svc.place_order(PlaceOrderCommand("ORD-2", "C1", VALID_CMD.lines)), Ok)
        self.assertIsInstance(svc.confirm_order("ORD-2"), Ok)
        confirmed_cancel = svc.cancel_order("ORD-2")
        self.assertIsInstance(confirmed_cancel, Ok)
        self.assertEqual(confirmed_cancel.value.status, "Cancelled")
        self.assertFalse(confirmed_cancel.value.can_cancel)
        self.assertEqual(len(inventory.released), 1)
        self.assertEqual(len(payment.refunded), 1)

    def test_ut_ord_044_cancel_invalid(self) -> None:
        """UT-ORD-044"""
        repo = InMemoryRepo()
        svc = make_service(repo=repo)
        self.assertEqual(svc.cancel_order("").error.code, "INVALID_ORDER_ID")
        self.assertEqual(svc.cancel_order("NO-SUCH").error.code, "ORDER_NOT_FOUND")
        self.assertIsInstance(svc.place_order(VALID_CMD), Ok)
        self.assertIsInstance(svc.cancel_order("ORD-1"), Ok)
        self.assertEqual(svc.cancel_order("ORD-1").error.code, "INVALID_ORDER_STATE")

    def test_ut_ord_045_cancel_compensation_failures(self) -> None:
        """UT-ORD-045"""
        repo = InMemoryRepo()
        setup = make_service(repo=repo)
        self.assertIsInstance(setup.place_order(VALID_CMD), Ok)
        self.assertIsInstance(setup.confirm_order("ORD-1"), Ok)

        release_fail = make_service(repo=repo, inventory=InventoryMock(fail_release=True))
        self.assertEqual(release_fail.cancel_order("ORD-1").error.code, "EXTERNAL_TIMEOUT")

        refund_fail = make_service(repo=repo, payment=PaymentMock(fail_refund=True))
        self.assertEqual(refund_fail.cancel_order("ORD-1").error.code, "EXTERNAL_TIMEOUT")

    def test_ut_ord_046_confirm_release_failure(self) -> None:
        """UT-ORD-046"""
        repo = InMemoryRepo()
        svc = make_service(
            repo=repo,
            inventory=InventoryMock(fail_release=True),
            payment=PaymentMock(fail_charge=True),
        )
        self.assertIsInstance(svc.place_order(VALID_CMD), Ok)
        self.assertEqual(svc.confirm_order("ORD-1").error.code, "EXTERNAL_TIMEOUT")

    def test_ut_ord_047_place_publish_failure(self) -> None:
        """UT-ORD-047"""
        svc = make_service(events=RecordingPublisher(fail=True))
        self.assertEqual(svc.place_order(VALID_CMD).error.code, "EVENT_PUBLISH_FAILED")

    def test_ut_ord_048_confirm_refund_failure(self) -> None:
        """UT-ORD-048"""
        repo = FlakyRepo(fail_after=1)
        svc = make_service(repo=repo, payment=PaymentMock(fail_refund=True))
        self.assertIsInstance(svc.place_order(VALID_CMD), Ok)
        self.assertEqual(svc.confirm_order("ORD-1").error.code, "EXTERNAL_TIMEOUT")

    def test_ut_ord_049_cancel_save_failure(self) -> None:
        """UT-ORD-049"""
        repo = FlakyRepo(fail_after=1)
        svc = make_service(repo=repo)
        self.assertIsInstance(svc.place_order(VALID_CMD), Ok)
        self.assertEqual(svc.cancel_order("ORD-1").error.code, "REPOSITORY_ERROR")

    def test_ut_ord_050_cancel_publish_failure(self) -> None:
        """UT-ORD-050"""
        repo = InMemoryRepo()
        svc = make_service(repo=repo, events=RecordingPublisher(fail_on_events=True))
        self.assertIsInstance(svc.place_order(VALID_CMD), Ok)
        self.assertEqual(svc.cancel_order("ORD-1").error.code, "EVENT_PUBLISH_FAILED")

    def test_ut_ord_055_confirm_stock_failure(self) -> None:
        """UT-ORD-055"""
        repo = InMemoryRepo()
        svc = make_service(repo=repo, inventory=InventoryMock(fail_reserve=True))
        self.assertIsInstance(svc.place_order(VALID_CMD), Ok)
        self.assertEqual(svc.confirm_order("ORD-1").error.code, "INSUFFICIENT_STOCK")

    def test_ut_ord_056_cancel_overflow(self) -> None:
        """UT-ORD-056"""
        repo = InMemoryRepo()
        huge = Order.reconstitute(
            create_order_id("ORD-HUGE").value,
            create_customer_id("CUST-1").value,
            (line("P1", 2, MAX_SAFE_INTEGER),),
            "Confirmed",
            1,
        ).value
        repo.data["ORD-HUGE"] = huge
        svc = make_service(repo=repo)
        self.assertEqual(svc.cancel_order("ORD-HUGE").error.code, "INVALID_MONEY_AMOUNT")

    def test_ut_ord_057_get_repo_failure(self) -> None:
        """UT-ORD-057"""
        svc = make_service(repo=InMemoryRepo(fail_find=True))
        self.assertEqual(svc.get_order("ORD-1").error.code, "REPOSITORY_ERROR")

    def test_ut_ord_058_confirm_repo_failure(self) -> None:
        """UT-ORD-058"""
        svc = make_service(repo=InMemoryRepo(fail_find=True))
        self.assertEqual(svc.confirm_order("ORD-1").error.code, "REPOSITORY_ERROR")

    def test_ut_ord_059_cancel_repo_failure(self) -> None:
        """UT-ORD-059"""
        svc = make_service(repo=InMemoryRepo(fail_find=True))
        self.assertEqual(svc.cancel_order("ORD-1").error.code, "REPOSITORY_ERROR")

    def test_ut_ord_064_confirm_overflow(self) -> None:
        """UT-ORD-064"""
        repo = InMemoryRepo()
        huge = Order.reconstitute(
            create_order_id("ORD-HUGE").value,
            create_customer_id("CUST-1").value,
            (line("P1", 2, MAX_SAFE_INTEGER),),
            "Draft",
            0,
        ).value
        repo.data["ORD-HUGE"] = huge
        svc = make_service(repo=repo)
        self.assertEqual(svc.confirm_order("ORD-HUGE").error.code, "INVALID_MONEY_AMOUNT")

    # ---------------- Infrastructure ----------------

    def test_ut_ord_014_mapper(self) -> None:
        """UT-ORD-014"""
        order = draft("ORD-100")
        record = to_order_record(order)
        self.assertEqual(record["version"], 0)
        self.assertNotIn("events", record)
        self.assertIsInstance(from_order_record(record), Ok)

        legacy = dict(record)
        del legacy["version"]
        self.assertIsInstance(from_order_record(legacy), Ok)

        self.assertEqual(from_order_record({**record, "id": ""}).error.code, "REPOSITORY_ERROR")
        self.assertEqual(from_order_record({**record, "customerId": ""}).error.code, "REPOSITORY_ERROR")
        self.assertEqual(
            from_order_record(
                {**record, "lines": [{"productId": "", "quantity": 1, "unitAmount": 100, "currency": "JPY"}]}
            ).error.code,
            "REPOSITORY_ERROR",
        )
        self.assertEqual(
            from_order_record(
                {**record, "lines": [{"productId": "P1", "quantity": 0, "unitAmount": 100, "currency": "JPY"}]}
            ).error.code,
            "REPOSITORY_ERROR",
        )
        self.assertEqual(
            from_order_record(
                {**record, "lines": [{"productId": "P1", "quantity": 1, "unitAmount": -5, "currency": "JPY"}]}
            ).error.code,
            "REPOSITORY_ERROR",
        )
        self.assertEqual(
            from_order_record(
                {**record, "lines": [{"productId": "P1", "quantity": 1, "unitAmount": 100, "currency": "EUR"}]}
            ).error.code,
            "REPOSITORY_ERROR",
        )
        self.assertEqual(from_order_record({**record, "lines": []}).error.code, "REPOSITORY_ERROR")
        self.assertEqual(from_order_record({**record, "version": -1}).error.code, "REPOSITORY_ERROR")
        self.assertEqual(from_order_record({**record, "status": "Unknown"}).error.code, "REPOSITORY_ERROR")

    def test_ut_ord_015_repository_save_find(self) -> None:
        """UT-ORD-015"""
        kv = MemoryKv()
        repo = DriverOrderRepository(kv)
        order = draft("ORD-100")
        self.assertIsInstance(repo.save(order), Ok)
        stored = json.loads(kv.data["ORD-100"])
        self.assertEqual(stored["version"], 1)
        found = repo.find_by_id(order.id)
        self.assertIsInstance(found, Ok)
        self.assertEqual(found.value.version, 1)
        self.assertEqual(repo.find_by_id(create_order_id("NONE").value).error.code, "ORDER_NOT_FOUND")

        same = Order.reconstitute(order.id, order.customer_id, order.lines, "Draft", 1).value
        self.assertIsInstance(repo.save(same), Ok)
        self.assertEqual(json.loads(kv.data["ORD-100"])["version"], 2)

    def test_ut_ord_016_repository_failures(self) -> None:
        """UT-ORD-016"""
        order = draft("ORD-100")
        broken = DriverOrderRepository(BrokenKv())
        self.assertEqual(broken.save(order).error.code, "REPOSITORY_ERROR")
        self.assertEqual(broken.find_by_id(order.id).error.code, "REPOSITORY_ERROR")
        corrupt = DriverOrderRepository(CorruptKv())
        self.assertEqual(corrupt.save(order).error.code, "REPOSITORY_ERROR")
        self.assertEqual(corrupt.find_by_id(order.id).error.code, "REPOSITORY_ERROR")

    def test_ut_ord_017_inventory_reserve_response(self) -> None:
        """UT-ORD-017"""
        order = draft("ORD-100")
        items = (SimpleNamespace(product_id="PROD-1", quantity=3),)
        ok = InventoryGateway(MockHttp(200), "http://inv/reserve")
        self.assertIsInstance(ok.reserve_stock(order.id, items), Ok)
        short = InventoryGateway(MockHttp(409), "http://inv/reserve")
        self.assertEqual(short.reserve_stock(order.id, items).error.code, "INSUFFICIENT_STOCK")

    def test_ut_ord_018_inventory_reserve_failure(self) -> None:
        """UT-ORD-018"""
        order = draft("ORD-100")
        items = (SimpleNamespace(product_id="PROD-1", quantity=3),)
        failed = InventoryGateway(MockHttp(500), "http://inv/reserve")
        self.assertEqual(failed.reserve_stock(order.id, items).error.code, "EXTERNAL_TIMEOUT")
        timeout = InventoryGateway(MockHttp(200, fail=True), "http://inv/reserve")
        self.assertEqual(timeout.reserve_stock(order.id, items).error.code, "EXTERNAL_TIMEOUT")

    def test_ut_ord_019_payment_charge_response(self) -> None:
        """UT-ORD-019"""
        order = draft("ORD-100")
        total = order.total_amount().value
        ok = PaymentGateway(MockHttp(200), "http://pay/charge")
        self.assertIsInstance(ok.charge(order.id, total), Ok)
        declined = PaymentGateway(MockHttp(402), "http://pay/charge")
        self.assertEqual(declined.charge(order.id, total).error.code, "PAYMENT_DECLINED")

    def test_ut_ord_020_payment_charge_failure(self) -> None:
        """UT-ORD-020"""
        order = draft("ORD-100")
        total = order.total_amount().value
        failed = PaymentGateway(MockHttp(503), "http://pay/charge")
        self.assertEqual(failed.charge(order.id, total).error.code, "EXTERNAL_TIMEOUT")
        timeout = PaymentGateway(MockHttp(200, fail=True), "http://pay/charge")
        self.assertEqual(timeout.charge(order.id, total).error.code, "EXTERNAL_TIMEOUT")

    def test_ut_ord_061_inventory_release(self) -> None:
        """UT-ORD-061"""
        order = draft("ORD-100")
        items = (SimpleNamespace(product_id="PROD-1", quantity=3),)
        ok = InventoryGateway(MockHttp(200), "http://inv/reserve")
        self.assertIsInstance(ok.release_stock(order.id, items), Ok)
        failed = InventoryGateway(MockHttp(500), "http://inv/reserve")
        self.assertEqual(failed.release_stock(order.id, items).error.code, "EXTERNAL_TIMEOUT")
        timeout = InventoryGateway(MockHttp(200, fail=True), "http://inv/reserve")
        self.assertEqual(timeout.release_stock(order.id, items).error.code, "EXTERNAL_TIMEOUT")
        explicit = InventoryGateway(MockHttp(200), "http://inv/reserve", "http://inv/release")
        self.assertIsInstance(explicit.release_stock(order.id, items), Ok)

    def test_ut_ord_062_payment_refund(self) -> None:
        """UT-ORD-062"""
        order = draft("ORD-100")
        total = order.total_amount().value
        ok = PaymentGateway(MockHttp(200), "http://pay/charge")
        self.assertIsInstance(ok.refund(order.id, total), Ok)
        failed = PaymentGateway(MockHttp(500), "http://pay/charge")
        self.assertEqual(failed.refund(order.id, total).error.code, "EXTERNAL_TIMEOUT")
        timeout = PaymentGateway(MockHttp(200, fail=True), "http://pay/charge")
        self.assertEqual(timeout.refund(order.id, total).error.code, "EXTERNAL_TIMEOUT")
        explicit = PaymentGateway(MockHttp(200), "http://pay/charge", "http://pay/refund")
        self.assertIsInstance(explicit.refund(order.id, total), Ok)

    def test_ut_ord_065_logging_event_publisher(self) -> None:
        """UT-ORD-065"""
        confirmed = draft("ORD-100").confirm().value
        confirmed_events = confirmed.pull_events()
        confirmed.clear_events()
        cancelled = confirmed.cancel().value
        events = confirmed_events + cancelled.pull_events()
        buffer = io.StringIO()
        with redirect_stdout(buffer):
            result = LoggingEventPublisher().publish(events)
        self.assertIsInstance(result, Ok)
        output = buffer.getvalue()
        self.assertEqual(output.count("DOMAIN_EVENT"), 2)
        self.assertIn("OrderConfirmedEvent", output)
        self.assertIn("OrderCancelledEvent", output)
        self.assertIsInstance(LoggingEventPublisher().publish(()), Ok)

    def test_ut_ord_066_version_conflict(self) -> None:
        """UT-ORD-066"""
        kv = MemoryKv()
        repo = DriverOrderRepository(kv)
        order = draft("ORD-100")
        self.assertIsInstance(repo.save(order), Ok)
        stale = Order.reconstitute(order.id, order.customer_id, order.lines, "Draft", 0).value
        self.assertEqual(repo.save(stale).error.code, "CONFLICT")

    def test_ut_ord_067_legacy_version(self) -> None:
        """UT-ORD-067"""
        order = draft("ORD-100")
        legacy = to_order_record(order)
        del legacy["version"]
        kv = MemoryKv({"ORD-100": json.dumps(legacy)})
        repo = DriverOrderRepository(kv)
        self.assertIsInstance(repo.save(order), Ok)
        self.assertEqual(json.loads(kv.data["ORD-100"])["version"], 1)

    def test_ut_ord_068_put_failure_after_new_key(self) -> None:
        """UT-ORD-068"""
        order = draft("ORD-100")
        repo = DriverOrderRepository(NewKeyPutFailKv())
        self.assertEqual(repo.save(order).error.code, "REPOSITORY_ERROR")

    # ---------------- Presentation ----------------

    def test_ut_ord_027_place_form(self) -> None:
        """UT-ORD-027"""
        dto = sample_dto()
        uc = MockUseCases()
        status, html = dispatch_request(uc, "GET", "/", "")
        self.assertEqual(status, 200)
        self.assertIn("add-line-btn", html)

        uc.place_res = Err(domain_error("EMPTY_ORDER_LINES", "invalid lines"))
        status, html = dispatch_request(
            uc, "POST", "/orders", "orderId=ORD-WEB-1&customerId=CUST-9&productId=BOOK-A"
        )
        self.assertEqual(status, 422)
        self.assertIn("EMPTY_ORDER_LINES", html)

        uc.place_res = Ok(dto)
        status, html = dispatch_request(
            uc,
            "POST",
            "/orders",
            "orderId=ORD-WEB-1&customerId=CUST-9&productId=BOOK-A&quantity=2&unitAmount=1200&currency=JPY",
        )
        self.assertEqual(status, 200)
        self.assertIn("Draft", html)
        self.assertIn("2400 JPY", html)

    def test_ut_ord_028_confirm_action(self) -> None:
        """UT-ORD-028"""
        uc = MockUseCases()
        uc.confirm_res = Err(infrastructure_error("INSUFFICIENT_STOCK", "out of stock"))
        uc.get_res = Ok(sample_dto())
        status, html = dispatch_request(uc, "POST", "/orders/ORD-WEB-1/confirm", "")
        self.assertEqual(status, 422)
        self.assertIn("INSUFFICIENT_STOCK", html)
        self.assertIn("Draft", html)

        uc.confirm_res = Ok(sample_dto("Confirmed", False, True))
        status, html = dispatch_request(uc, "POST", "/orders/ORD-WEB-1/confirm", "")
        self.assertEqual(status, 200)
        self.assertIn("Confirmed", html)
        self.assertIn("confirm-btn\" disabled", html)

    def test_ut_ord_029_cancel_action(self) -> None:
        """UT-ORD-029"""
        uc = MockUseCases()
        uc.cancel_res = Err(infrastructure_error("REPOSITORY_ERROR", "db busy"))
        uc.get_res = Ok(sample_dto("Confirmed", False, True))
        status, html = dispatch_request(uc, "POST", "/orders/ORD-WEB-1/cancel", "")
        self.assertEqual(status, 422)
        self.assertIn("REPOSITORY_ERROR", html)

        uc.cancel_res = Ok(sample_dto("Cancelled", False, False))
        status, html = dispatch_request(uc, "POST", "/orders/ORD-WEB-1/cancel", "")
        self.assertEqual(status, 200)
        self.assertIn("Cancelled", html)
        self.assertIn("confirm-btn\" disabled", html)
        self.assertIn("cancel-btn\" disabled", html)

    def test_ut_ord_030_detail_and_404_routes(self) -> None:
        """UT-ORD-030"""
        uc = MockUseCases()
        uc.get_res = Ok(sample_dto())
        status, html = dispatch_request(uc, "GET", "/orders/ORD-WEB-1", "")
        self.assertEqual(status, 200)
        self.assertIn("CUST-9", html)

        uc.get_res = Err(infrastructure_error("ORDER_NOT_FOUND", "missing"))
        status, html = dispatch_request(uc, "GET", "/orders/UNKNOWN", "")
        self.assertEqual(status, 404)
        self.assertIn("ORDER_NOT_FOUND", html)

        status, html = dispatch_request(uc, "GET", "/not-exist", "")
        self.assertEqual(status, 404)
        self.assertIn("Page Not Found", html)

        uc.get_res = Err(domain_error("UNKNOWN_CODE", "raw fallback"))
        status, html = dispatch_request(uc, "GET", "/orders/ORD-WEB-1", "")
        self.assertEqual(status, 404)
        self.assertIn("UNKNOWN_CODE: raw fallback", html)
        self.assertEqual(localize_error(EN_MESSAGES, uc.get_res.error), "raw fallback")

        uc.confirm_res = Err(infrastructure_error("ORDER_NOT_FOUND", "missing"))
        status, html = dispatch_request(uc, "POST", "/orders/UNKNOWN/confirm", "")
        self.assertEqual(status, 404)
        uc.cancel_res = Err(infrastructure_error("ORDER_NOT_FOUND", "missing"))
        status, html = dispatch_request(uc, "POST", "/orders/UNKNOWN/cancel", "")
        self.assertEqual(status, 404)
        status, html = dispatch_request(uc, "POST", "/unknown-post", "")
        self.assertEqual(status, 404)
        status, html = dispatch_request(uc, "PUT", "/", "")
        self.assertEqual(status, 404)

    def test_ut_ord_031_localization(self) -> None:
        """UT-ORD-031"""
        uc = MockUseCases()
        uc.get_res = Ok(sample_dto())
        with run_order_web_server(uc, 0, JA_MESSAGES) as ja_url:
            subprocess.run(
                [
                    "node",
                    str(ROOT / "scripts" / "browser_driver.mjs"),
                    json.dumps(
                        [
                            {"type": "goto", "url": f"{ja_url}/"},
                            {"type": "assertAttr", "selector": "html", "attr": "lang", "expected": "ja"},
                            {"type": "assertText", "selector": "h1", "expected": "注文作成"},
                            {"type": "assertText", "selector": "[data-testid='place-order-btn']", "expected": "注文を確定する"},
                            {"type": "goto", "url": f"{ja_url}/orders/ORD-WEB-1"},
                            {"type": "assertText", "selector": "h1", "expected": "注文 ORD-WEB-1"},
                            {"type": "assertText", "selector": "[data-testid='confirm-btn']", "expected": "注文承認"},
                        ]
                    ),
                ],
                check=True,
                timeout=25,
            )
        with run_order_web_server(uc, 0, EN_MESSAGES) as en_url:
            subprocess.run(
                [
                    "node",
                    str(ROOT / "scripts" / "browser_driver.mjs"),
                    json.dumps(
                        [
                            {"type": "goto", "url": f"{en_url}/"},
                            {"type": "assertAttr", "selector": "html", "attr": "lang", "expected": "en"},
                            {"type": "assertText", "selector": "h1", "expected": "Place Order"},
                            {"type": "assertText", "selector": "[data-testid='place-order-btn']", "expected": "Place Order"},
                        ]
                    ),
                ],
                check=True,
                timeout=25,
            )

    def test_ut_ord_051_multi_line_form(self) -> None:
        """UT-ORD-051"""
        dto = sample_dto(
            total=4000,
            lines=(
                OrderLineDto("BOOK-A", 1, create_money(1000, "JPY").value),
                OrderLineDto("BOOK-B", 2, create_money(1500, "JPY").value),
            ),
        )
        uc = MockUseCases()
        uc.place_res = Ok(dto)
        with run_order_web_server(uc, 0) as base_url:
            subprocess.run(
                [
                    "node",
                    str(ROOT / "scripts" / "browser_driver.mjs"),
                    json.dumps(
                        [
                            {"type": "goto", "url": f"{base_url}/"},
                            {"type": "fill", "selector": "input[name='orderId']", "value": "ORD-WEB-2"},
                            {"type": "fill", "selector": "input[name='customerId']", "value": "CUST-9"},
                            {"type": "fill", "selector": "#order-lines .order-line:nth-child(1) input[name='productId']", "value": "BOOK-A"},
                            {"type": "clickNoWait", "selector": "[data-testid='add-line-btn']"},
                            {"type": "fill", "selector": "#order-lines .order-line:nth-child(2) input[name='productId']", "value": "BOOK-B"},
                            {"type": "fill", "selector": "#order-lines .order-line:nth-child(2) input[name='quantity']", "value": "2"},
                            {"type": "fill", "selector": "#order-lines .order-line:nth-child(2) input[name='unitAmount']", "value": "1500"},
                            {"type": "click", "selector": "[data-testid='place-order-btn']"},
                            {"type": "assertText", "selector": "[data-testid='order-status']", "expected": "Draft"},
                            {"type": "assertText", "selector": "[data-testid='order-total']", "expected": "4000 JPY"},
                        ]
                    ),
                ],
                check=True,
                timeout=25,
            )

        # Input defense: missing/non-numeric/repeated fields never raise a 500.
        capture = CapturingUseCases()
        capture.result = Ok(dto)
        status, _ = dispatch_request(capture, "POST", "/orders", "productId=BOOK-A")
        self.assertEqual(status, 200)
        self.assertEqual(capture.last_cmd.order_id, "")
        self.assertEqual(capture.last_cmd.customer_id, "")
        self.assertEqual(len(capture.last_cmd.lines), 1)
        self.assertEqual(capture.last_cmd.lines[0].quantity, 0)
        self.assertEqual(capture.last_cmd.lines[0].unit_amount, -1)
        self.assertEqual(capture.last_cmd.lines[0].currency, "")

        status, _ = dispatch_request(
            capture,
            "POST",
            "/orders",
            "orderId=O&customerId=C&quantity=abc&unitAmount=xyz&currency=EUR&productId=P",
        )
        self.assertEqual(status, 200)
        self.assertEqual(capture.last_cmd.lines[0].quantity, 0)
        self.assertEqual(capture.last_cmd.lines[0].unit_amount, -1)
        self.assertEqual(capture.last_cmd.lines[0].currency, "EUR")

        status, _ = dispatch_request(
            capture,
            "POST",
            "/orders",
            "orderId=O&customerId=C&productId=P&quantity=²&unitAmount=²&currency=JPY",
        )
        self.assertEqual(status, 200)
        self.assertEqual(capture.last_cmd.lines[0].quantity, 0)
        self.assertEqual(capture.last_cmd.lines[0].unit_amount, -1)

        status, _ = dispatch_request(
            capture,
            "POST",
            "/orders",
            "orderId=O&customerId=C&productId=A&productId=B&quantity=1&quantity=2&unitAmount=100&unitAmount=200&currency=JPY&currency=USD",
        )
        self.assertEqual(status, 200)
        self.assertEqual(len(capture.last_cmd.lines), 2)
        self.assertEqual(capture.last_cmd.lines[1].product_id, "B")
        self.assertEqual(capture.last_cmd.lines[1].quantity, 2)
        self.assertEqual(capture.last_cmd.lines[1].unit_amount, 200)
        self.assertEqual(capture.last_cmd.lines[1].currency, "USD")

        status, _ = dispatch_request(capture, "POST", "/orders", "")
        self.assertEqual(status, 200)
        self.assertEqual(capture.last_cmd.lines, ())


if __name__ == "__main__":
    unittest.main()

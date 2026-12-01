package order_test

import (
	"math"
	"reflect"
	"testing"

	domainorder "example.com/ordering-go/internal/domain/entities/order"
	ordervo "example.com/ordering-go/internal/domain/value_objects/order"
	sharedvo "example.com/ordering-go/internal/domain/value_objects/shared"
)

func line(productID string, quantity int, unitAmount int64, currency sharedvo.Currency) domainorder.OrderLine {
	return domainorder.NewOrderLine(
		sharedvo.NewProductId(productID).Value,
		ordervo.NewQuantity(quantity).Value,
		sharedvo.NewMoney(unitAmount, currency).Value,
	)
}

func draftOrder(id string) domainorder.Order {
	return domainorder.NewOrder(
		sharedvo.NewOrderId(id).Value,
		sharedvo.NewCustomerId("CUST-1").Value,
		[]domainorder.OrderLine{line("PROD-1", 2, 500, sharedvo.CurrencyJPY)},
	).Value
}

func assertUnexportedFields(t *testing.T, value any) {
	t.Helper()
	typ := reflect.TypeOf(value)
	for i := 0; i < typ.NumField(); i++ {
		field := typ.Field(i)
		if field.PkgPath == "" {
			t.Fatalf("%s.%s is exported; aggregate and value-object fields must be unexported", typ.Name(), field.Name)
		}
	}
}

// UT-ORD-001
func TestUT_ORD_001_OrderIdValidation(t *testing.T) {
	if sharedvo.NewOrderId(" ").Ok {
		t.Fatalf("expected INVALID_ORDER_ID for whitespace")
	}
	result := sharedvo.NewOrderId(" ORD-1 ")
	if !result.Ok || result.Value.Value() != "ORD-1" {
		t.Fatalf("expected trimmed OrderId")
	}
}

// UT-ORD-002
func TestUT_ORD_002_CustomerIdValidation(t *testing.T) {
	if sharedvo.NewCustomerId("").Ok {
		t.Fatalf("expected INVALID_CUSTOMER_ID")
	}
	if !sharedvo.NewCustomerId(" CUST-1 ").Ok {
		t.Fatalf("expected trimmed CustomerId")
	}
}

// UT-ORD-003
func TestUT_ORD_003_ProductIdValidation(t *testing.T) {
	if sharedvo.NewProductId("").Ok {
		t.Fatalf("expected INVALID_PRODUCT_ID")
	}
	if !sharedvo.NewProductId(" PROD-1 ").Ok {
		t.Fatalf("expected trimmed ProductId")
	}
}

// UT-ORD-004
func TestUT_ORD_004_QuantityBoundaries(t *testing.T) {
	if ordervo.NewQuantity(0).Ok || ordervo.NewQuantity(101).Ok {
		t.Fatalf("expected quantity bounds errors")
	}
	if !ordervo.NewQuantity(1).Ok || !ordervo.NewQuantity(100).Ok {
		t.Fatalf("expected boundary quantities to be accepted")
	}
}

// UT-ORD-005
func TestUT_ORD_005_MoneyValidation(t *testing.T) {
	if sharedvo.NewMoney(-1, sharedvo.CurrencyJPY).Ok {
		t.Fatalf("expected INVALID_MONEY_AMOUNT")
	}
	if !sharedvo.NewMoney(0, sharedvo.CurrencyJPY).Ok || !sharedvo.NewMoney(500, sharedvo.CurrencyJPY).Ok {
		t.Fatalf("expected non-negative JPY amounts to be accepted")
	}
	if !sharedvo.NewMoney(5, sharedvo.CurrencyUSD).Ok {
		t.Fatalf("expected USD to be accepted")
	}
	if sharedvo.NewMoney(5, sharedvo.Currency("EUR")).Ok {
		t.Fatalf("expected unsupported currency error")
	}
}

// UT-ORD-006
func TestUT_ORD_006_MoneyArithmeticCurrency(t *testing.T) {
	jpy := sharedvo.NewMoney(500, sharedvo.CurrencyJPY).Value
	usd := sharedvo.NewMoney(5, sharedvo.CurrencyUSD).Value
	quantity := ordervo.NewQuantity(2).Value
	subtotal := sharedvo.MultiplyMoney(jpy, quantity)
	if !subtotal.Ok || subtotal.Value.Amount() != 1000 {
		t.Fatalf("expected 1000 JPY")
	}
	if sharedvo.AddMoney(jpy, usd).Ok {
		t.Fatalf("expected CURRENCY_MISMATCH")
	}
	sum := sharedvo.AddMoney(jpy, subtotal.Value)
	if !sum.Ok || sum.Value.Amount() != 1500 {
		t.Fatalf("expected 1500 JPY")
	}
}

// UT-ORD-007
func TestUT_ORD_007_NewOrderRejectsEmptyLines(t *testing.T) {
	result := domainorder.NewOrder(
		sharedvo.NewOrderId("ORD-1").Value,
		sharedvo.NewCustomerId("CUST-1").Value,
		nil,
	)
	if result.Ok || result.Error.Code != "EMPTY_ORDER_LINES" {
		t.Fatalf("expected EMPTY_ORDER_LINES")
	}
}

// UT-ORD-008
func TestUT_ORD_008_NewOrderRejectsTooManyLines(t *testing.T) {
	lines := make([]domainorder.OrderLine, 0, 6)
	for _, id := range []string{"P1", "P2", "P3", "P4", "P5", "P6"} {
		lines = append(lines, line(id, 2, 500, sharedvo.CurrencyJPY))
	}
	result := domainorder.NewOrder(
		sharedvo.NewOrderId("ORD-1").Value,
		sharedvo.NewCustomerId("CUST-1").Value,
		lines,
	)
	if result.Ok || result.Error.Code != "TOO_MANY_ORDER_LINES" {
		t.Fatalf("expected TOO_MANY_ORDER_LINES")
	}
}

// UT-ORD-009
func TestUT_ORD_009_NewOrderRejectsDuplicateProduct(t *testing.T) {
	result := domainorder.NewOrder(
		sharedvo.NewOrderId("ORD-1").Value,
		sharedvo.NewCustomerId("CUST-1").Value,
		[]domainorder.OrderLine{
			line("PROD-1", 2, 500, sharedvo.CurrencyJPY),
			line("PROD-1", 2, 500, sharedvo.CurrencyJPY),
		},
	)
	if result.Ok || result.Error.Code != "DUPLICATE_PRODUCT" {
		t.Fatalf("expected DUPLICATE_PRODUCT")
	}
}

// UT-ORD-010
func TestUT_ORD_010_NewOrderRejectsCurrencyMismatch(t *testing.T) {
	result := domainorder.NewOrder(
		sharedvo.NewOrderId("ORD-1").Value,
		sharedvo.NewCustomerId("CUST-1").Value,
		[]domainorder.OrderLine{
			line("PROD-1", 2, 500, sharedvo.CurrencyJPY),
			line("PROD-2", 2, 5, sharedvo.CurrencyUSD),
		},
	)
	if result.Ok || result.Error.Code != "CURRENCY_MISMATCH" {
		t.Fatalf("expected CURRENCY_MISMATCH")
	}
}

// UT-ORD-011
func TestUT_ORD_011_NewOrderComputesTotal(t *testing.T) {
	order := draftOrder("ORD-1")
	if order.Status() != domainorder.StatusDraft || order.Version() != 0 {
		t.Fatalf("expected Draft order with version 0")
	}
	total := order.TotalAmount()
	if !total.Ok || total.Value.Amount() != 1000 {
		t.Fatalf("expected total 1000 JPY")
	}
	if (domainorder.Order{}).TotalAmount().Error.Code != "EMPTY_ORDER_LINES" {
		t.Fatalf("expected EMPTY_ORDER_LINES for an empty aggregate")
	}
}

// UT-ORD-012
func TestUT_ORD_012_ConfirmTransition(t *testing.T) {
	order := draftOrder("ORD-1")
	confirmedResult := order.Confirm()
	if !confirmedResult.Ok || confirmedResult.Value.Status() != domainorder.StatusConfirmed {
		t.Fatalf("expected Confirmed status")
	}
	confirmed := confirmedResult.Value
	if confirmed.CanConfirm() || !confirmed.CanCancel() {
		t.Fatalf("unexpected transition predicates after confirm")
	}
	events := confirmed.PullEvents()
	if len(events) != 1 || events[0].Type != domainorder.OrderConfirmedEvent {
		t.Fatalf("expected OrderConfirmedEvent")
	}
	if confirmed.Confirm().Error.Code != "INVALID_ORDER_STATE" {
		t.Fatalf("expected INVALID_ORDER_STATE on second confirm")
	}
}

// UT-ORD-013
func TestUT_ORD_013_CancelTransition(t *testing.T) {
	confirmed := draftOrder("ORD-1").Confirm().Value
	confirmed.ClearEvents()
	cancelledResult := confirmed.Cancel()
	if !cancelledResult.Ok || cancelledResult.Value.Status() != domainorder.StatusCancelled {
		t.Fatalf("expected Cancelled status")
	}
	cancelled := cancelledResult.Value
	if cancelled.CanConfirm() || cancelled.CanCancel() {
		t.Fatalf("unexpected transition predicates after cancel")
	}
	events := cancelled.PullEvents()
	if len(events) != 1 || events[0].Type != domainorder.OrderCancelledEvent {
		t.Fatalf("expected OrderCancelledEvent")
	}
	if cancelled.Cancel().Error.Code != "INVALID_ORDER_STATE" {
		t.Fatalf("expected INVALID_ORDER_STATE on second cancel")
	}
}

// UT-ORD-032
func TestUT_ORD_032_ValueObjectsRejectExternalConstruction(t *testing.T) {
	assertUnexportedFields(t, sharedvo.OrderId{})
	assertUnexportedFields(t, sharedvo.CustomerId{})
	assertUnexportedFields(t, sharedvo.ProductId{})
	assertUnexportedFields(t, ordervo.Quantity{})
	assertUnexportedFields(t, sharedvo.Money{})
	assertUnexportedFields(t, domainorder.Order{})
	assertUnexportedFields(t, domainorder.OrderLine{})

	if sharedvo.NewOrderId("").Ok || sharedvo.NewCustomerId("").Ok || sharedvo.NewProductId("").Ok {
		t.Fatalf("expected identifier factories to reject empty values")
	}
	if ordervo.NewQuantity(0).Ok || ordervo.NewQuantity(101).Ok {
		t.Fatalf("expected quantity factory to reject invalid values")
	}
	if sharedvo.NewMoney(-1, sharedvo.CurrencyJPY).Ok || sharedvo.NewMoney(1, sharedvo.Currency("EUR")).Ok {
		t.Fatalf("expected money factory to reject invalid values")
	}
}

// UT-ORD-033
func TestUT_ORD_033_CreateAndReconstituteAreSeparate(t *testing.T) {
	oid := sharedvo.NewOrderId("ORD-1").Value
	cid := sharedvo.NewCustomerId("CUST-1").Value
	lines := []domainorder.OrderLine{line("PROD-1", 2, 500, sharedvo.CurrencyJPY)}

	created := domainorder.NewOrder(oid, cid, lines)
	if !created.Ok || created.Value.Status() != domainorder.StatusDraft || created.Value.Version() != 0 {
		t.Fatalf("expected new orders to be Draft at version 0")
	}
	if len(created.Value.PullEvents()) != 0 {
		t.Fatalf("expected new orders to have no pending events")
	}

	rehydrated := domainorder.RehydrateOrder(oid, cid, lines, domainorder.StatusConfirmed, 1)
	if !rehydrated.Ok || rehydrated.Value.Status() != domainorder.StatusConfirmed || rehydrated.Value.Version() != 1 {
		t.Fatalf("expected reconstitution of persisted state")
	}
	if len(rehydrated.Value.PullEvents()) != 0 {
		t.Fatalf("expected reconstituted orders to have no pending events")
	}

	if domainorder.RehydrateOrder(oid, cid, nil, domainorder.StatusDraft, 0).Error.Code != "EMPTY_ORDER_LINES" {
		t.Fatalf("expected EMPTY_ORDER_LINES")
	}
	if domainorder.RehydrateOrder(oid, cid, lines, domainorder.StatusDraft, -1).Error.Code != "INVALID_ORDER_STATE" {
		t.Fatalf("expected INVALID_ORDER_STATE for negative version")
	}
	if domainorder.RehydrateOrder(oid, cid, lines, domainorder.OrderStatus("Unknown"), 0).Error.Code != "INVALID_ORDER_STATE" {
		t.Fatalf("expected INVALID_ORDER_STATE for unknown status")
	}
}

// UT-ORD-034
func TestUT_ORD_034_EntityEqualityUsesIdentity(t *testing.T) {
	draft := draftOrder("ORD-SAME")
	confirmed := domainorder.RehydrateOrder(
		sharedvo.NewOrderId("ORD-SAME").Value,
		sharedvo.NewCustomerId("CUST-1").Value,
		[]domainorder.OrderLine{line("PROD-1", 2, 500, sharedvo.CurrencyJPY)},
		domainorder.StatusConfirmed,
		1,
	).Value
	other := draftOrder("ORD-OTHER")
	if !draft.Equals(confirmed) {
		t.Fatalf("expected equality by OrderId despite different state")
	}
	if draft.Equals(other) {
		t.Fatalf("expected inequality for different OrderId")
	}
}

// UT-ORD-035
func TestUT_ORD_035_DomainEventLifecycle(t *testing.T) {
	confirmed := draftOrder("ORD-1").Confirm().Value
	if len(confirmed.PullEvents()) != 1 {
		t.Fatalf("expected one pulled event")
	}
	if len(confirmed.PullEvents()) != 0 {
		t.Fatalf("expected events to be cleared after pull")
	}
	confirmed.ClearEvents()
	if len(confirmed.PullEvents()) != 0 {
		t.Fatalf("expected clearEvents to discard pending events")
	}
}

// UT-ORD-036
func TestUT_ORD_036_TransitionPredicates(t *testing.T) {
	draft := draftOrder("ORD-1")
	if !draft.CanConfirm() || !draft.CanCancel() {
		t.Fatalf("unexpected draft predicates")
	}
	confirmed := draft.Confirm().Value
	if confirmed.CanConfirm() || !confirmed.CanCancel() {
		t.Fatalf("unexpected confirmed predicates")
	}
	cancelled := confirmed.Cancel().Value
	if cancelled.CanConfirm() || cancelled.CanCancel() {
		t.Fatalf("unexpected cancelled predicates")
	}
}

// UT-ORD-037
func TestUT_ORD_037_ForgedOrderLineIsRejected(t *testing.T) {
	result := domainorder.NewOrder(
		sharedvo.NewOrderId("ORD-1").Value,
		sharedvo.NewCustomerId("CUST-1").Value,
		[]domainorder.OrderLine{{}},
	)
	if result.Ok || result.Error.Code != "INVALID_PRODUCT_ID" {
		t.Fatalf("expected INVALID_PRODUCT_ID for a zero-value OrderLine")
	}
}

// UT-ORD-038
func TestUT_ORD_038_MoneyArithmeticOverflow(t *testing.T) {
	max := sharedvo.NewMoney(math.MaxInt64, sharedvo.CurrencyJPY).Value
	one := sharedvo.NewMoney(1, sharedvo.CurrencyJPY).Value
	if sharedvo.AddMoney(max, one).Error.Code != "INVALID_MONEY_AMOUNT" {
		t.Fatalf("expected addition overflow")
	}
	if sharedvo.MultiplyMoney(max, ordervo.NewQuantity(2).Value).Error.Code != "INVALID_MONEY_AMOUNT" {
		t.Fatalf("expected multiplication overflow")
	}
}

// UT-ORD-039
func TestUT_ORD_039_ForgedQuantityOrMoneyIsRejected(t *testing.T) {
	product := sharedvo.NewProductId("P1").Value
	money := sharedvo.NewMoney(100, sharedvo.CurrencyJPY).Value
	quantity := ordervo.NewQuantity(1).Value

	zeroQuantityLine := domainorder.NewOrderLine(product, ordervo.Quantity{}, money)
	zeroMoneyLine := domainorder.NewOrderLine(product, quantity, sharedvo.Money{})

	if result := domainorder.NewOrder(
		sharedvo.NewOrderId("ORD-1").Value,
		sharedvo.NewCustomerId("CUST-1").Value,
		[]domainorder.OrderLine{zeroQuantityLine},
	); result.Ok || result.Error.Code != "INVALID_QUANTITY" {
		t.Fatalf("expected INVALID_QUANTITY for a zero-value Quantity")
	}
	if result := domainorder.NewOrder(
		sharedvo.NewOrderId("ORD-1").Value,
		sharedvo.NewCustomerId("CUST-1").Value,
		[]domainorder.OrderLine{zeroMoneyLine},
	); result.Ok || result.Error.Code != "CURRENCY_MISMATCH" {
		t.Fatalf("expected CURRENCY_MISMATCH for a zero-value Money")
	}
}

// UT-ORD-052
func TestUT_ORD_052_TotalAmountOverflow(t *testing.T) {
	half := int64(math.MaxInt64)/2 + 1
	order := domainorder.NewOrder(
		sharedvo.NewOrderId("ORD-SUM").Value,
		sharedvo.NewCustomerId("CUST-1").Value,
		[]domainorder.OrderLine{
			line("P1", 1, half, sharedvo.CurrencyJPY),
			line("P2", 1, half, sharedvo.CurrencyJPY),
		},
	).Value
	if order.TotalAmount().Error.Code != "INVALID_MONEY_AMOUNT" {
		t.Fatalf("expected INVALID_MONEY_AMOUNT on total overflow")
	}
}

// UT-ORD-053
func TestUT_ORD_053_ValueObjectEquality(t *testing.T) {
	if !sharedvo.NewOrderId("A").Value.Equals(sharedvo.NewOrderId("A").Value) {
		t.Fatalf("expected equal OrderId")
	}
	if sharedvo.NewOrderId("A").Value.Equals(sharedvo.NewOrderId("B").Value) {
		t.Fatalf("expected unequal OrderId")
	}
	if !sharedvo.NewCustomerId("A").Value.Equals(sharedvo.NewCustomerId("A").Value) {
		t.Fatalf("expected equal CustomerId")
	}
	if !sharedvo.NewProductId("A").Value.Equals(sharedvo.NewProductId("A").Value) {
		t.Fatalf("expected equal ProductId")
	}
	if !ordervo.NewQuantity(1).Value.Equals(ordervo.NewQuantity(1).Value) {
		t.Fatalf("expected equal Quantity")
	}
	if ordervo.NewQuantity(1).Value.Equals(ordervo.NewQuantity(2).Value) {
		t.Fatalf("expected unequal Quantity")
	}
	if !sharedvo.NewMoney(1, sharedvo.CurrencyJPY).Value.Equals(sharedvo.NewMoney(1, sharedvo.CurrencyJPY).Value) {
		t.Fatalf("expected equal Money")
	}
	if sharedvo.NewMoney(1, sharedvo.CurrencyJPY).Value.Equals(sharedvo.NewMoney(1, sharedvo.CurrencyUSD).Value) {
		t.Fatalf("expected unequal Money for different currencies")
	}
	lineA := line("P1", 1, 100, sharedvo.CurrencyJPY)
	lineB := line("P1", 1, 100, sharedvo.CurrencyJPY)
	lineC := line("P2", 1, 100, sharedvo.CurrencyJPY)
	if !lineA.Equals(lineB) || lineA.Equals(lineC) {
		t.Fatalf("unexpected OrderLine equality")
	}
}

// UT-ORD-054
func TestUT_ORD_054_NewMoneyFactory(t *testing.T) {
	if !sharedvo.NewMoney(10, sharedvo.CurrencyJPY).Ok {
		t.Fatalf("expected valid Money")
	}
	if sharedvo.NewMoney(-1, sharedvo.CurrencyJPY).Error.Code != "INVALID_MONEY_AMOUNT" {
		t.Fatalf("expected INVALID_MONEY_AMOUNT")
	}
}

// UT-ORD-063
func TestUT_ORD_063_ConfirmOverflow(t *testing.T) {
	half := int64(math.MaxInt64)/2 + 1
	order := domainorder.NewOrder(
		sharedvo.NewOrderId("ORD-CONFIRM-OVERFLOW").Value,
		sharedvo.NewCustomerId("CUST-1").Value,
		[]domainorder.OrderLine{
			line("P1", 1, half, sharedvo.CurrencyJPY),
			line("P2", 1, half, sharedvo.CurrencyJPY),
		},
	).Value
	if order.Confirm().Error.Code != "INVALID_MONEY_AMOUNT" {
		t.Fatalf("expected INVALID_MONEY_AMOUNT on confirm overflow")
	}
}

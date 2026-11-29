package ordersvc_test

import (
	"math"
	"testing"

	orderdto "example.com/ordering-go/internal/application/dtos/order"
	inventoryport "example.com/ordering-go/internal/application/ports/inventory"
	ordersvc "example.com/ordering-go/internal/application/services/order"
	domainorder "example.com/ordering-go/internal/domain/entities/order"
	orderrepo "example.com/ordering-go/internal/domain/repositories/order"
	"example.com/ordering-go/internal/domain/shared"
	ordervo "example.com/ordering-go/internal/domain/value_objects/order"
	sharedvo "example.com/ordering-go/internal/domain/value_objects/shared"
)

var _ orderdto.OrderUseCases = (*ordersvc.OrderApplicationService)(nil)
var _ orderrepo.OrderRepository = (*memRepo)(nil)

type memRepo struct {
	data     map[string]domainorder.Order
	failSave bool
	failFind bool
}

func newMemRepo() *memRepo {
	return &memRepo{data: map[string]domainorder.Order{}}
}

func (m *memRepo) Save(order domainorder.Order) shared.Result[struct{}, shared.InfrastructureError] {
	if m.failSave {
		return shared.Failure[struct{}, shared.InfrastructureError](shared.NewInfrastructureError("REPOSITORY_ERROR", "db down"))
	}
	m.data[order.ID().Value()] = order
	return shared.Success[struct{}, shared.InfrastructureError](struct{}{})
}

func (m *memRepo) FindById(orderId sharedvo.OrderId) shared.Result[domainorder.Order, shared.InfrastructureError] {
	if m.failFind {
		return shared.Failure[domainorder.Order, shared.InfrastructureError](shared.NewInfrastructureError("REPOSITORY_ERROR", "db down"))
	}
	found, ok := m.data[orderId.Value()]
	if !ok {
		return shared.Failure[domainorder.Order, shared.InfrastructureError](shared.NewInfrastructureError("ORDER_NOT_FOUND", "missing"))
	}
	return shared.Success[domainorder.Order, shared.InfrastructureError](found)
}

type failSaveRepo struct {
	base *memRepo
}

func (r *failSaveRepo) Save(domainorder.Order) shared.Result[struct{}, shared.InfrastructureError] {
	return shared.Failure[struct{}, shared.InfrastructureError](shared.NewInfrastructureError("REPOSITORY_ERROR", "save fail"))
}

func (r *failSaveRepo) FindById(orderId sharedvo.OrderId) shared.Result[domainorder.Order, shared.InfrastructureError] {
	return r.base.FindById(orderId)
}

type stubInventory struct {
	reserveErr *shared.InfrastructureError
	releaseErr *shared.InfrastructureError
	reserved   bool
	released   bool
}

func (s *stubInventory) ReserveStock(sharedvo.OrderId, []inventoryport.ReserveStockItem) shared.Result[struct{}, shared.InfrastructureError] {
	s.reserved = true
	if s.reserveErr != nil {
		return shared.Failure[struct{}, shared.InfrastructureError](*s.reserveErr)
	}
	return shared.Success[struct{}, shared.InfrastructureError](struct{}{})
}

func (s *stubInventory) ReleaseStock(sharedvo.OrderId, []inventoryport.ReserveStockItem) shared.Result[struct{}, shared.InfrastructureError] {
	s.released = true
	if s.releaseErr != nil {
		return shared.Failure[struct{}, shared.InfrastructureError](*s.releaseErr)
	}
	return shared.Success[struct{}, shared.InfrastructureError](struct{}{})
}

type stubPayment struct {
	chargeErr *shared.InfrastructureError
	refundErr *shared.InfrastructureError
	charged   bool
	refunded  bool
}

func (s *stubPayment) Charge(sharedvo.OrderId, sharedvo.Money) shared.Result[struct{}, shared.InfrastructureError] {
	s.charged = true
	if s.chargeErr != nil {
		return shared.Failure[struct{}, shared.InfrastructureError](*s.chargeErr)
	}
	return shared.Success[struct{}, shared.InfrastructureError](struct{}{})
}

func (s *stubPayment) Refund(sharedvo.OrderId, sharedvo.Money) shared.Result[struct{}, shared.InfrastructureError] {
	s.refunded = true
	if s.refundErr != nil {
		return shared.Failure[struct{}, shared.InfrastructureError](*s.refundErr)
	}
	return shared.Success[struct{}, shared.InfrastructureError](struct{}{})
}

type stubEvents struct {
	fail      bool
	published []domainorder.DomainEvent
}

func (s *stubEvents) Publish(events []domainorder.DomainEvent) shared.Result[struct{}, shared.InfrastructureError] {
	if s.fail {
		return shared.Failure[struct{}, shared.InfrastructureError](shared.NewInfrastructureError("EVENT_PUBLISH_FAILED", "bus down"))
	}
	s.published = append(s.published, events...)
	return shared.Success[struct{}, shared.InfrastructureError](struct{}{})
}

func validCommand(orderId string) orderdto.PlaceOrderCommand {
	return orderdto.PlaceOrderCommand{
		OrderId:    orderId,
		CustomerId: "CUST-1",
		Lines: []orderdto.PlaceOrderLineInput{
			{ProductId: "P1", Quantity: 2, UnitAmount: 500, Currency: sharedvo.CurrencyJPY},
		},
	}
}

func newService(repo orderrepo.OrderRepository, inventory *stubInventory, payment *stubPayment, events *stubEvents) *ordersvc.OrderApplicationService {
	return ordersvc.NewOrderApplicationService(repo, inventory, payment, events)
}

func hugeOrder(id string, status domainorder.OrderStatus, version int) domainorder.Order {
	return domainorder.RehydrateOrder(
		sharedvo.NewOrderId(id).Value,
		sharedvo.NewCustomerId("CUST-1").Value,
		[]domainorder.OrderLine{
			domainorder.NewOrderLine(
				sharedvo.NewProductId("P1").Value,
				ordervo.NewQuantity(2).Value,
				sharedvo.NewMoney(math.MaxInt64, sharedvo.CurrencyJPY).Value,
			),
		},
		status,
		version,
	).Value
}

// UT-ORD-021
func TestUT_ORD_021_PlaceOrderPersistsDraft(t *testing.T) {
	events := &stubEvents{}
	service := newService(newMemRepo(), &stubInventory{}, &stubPayment{}, events)
	result := service.PlaceOrder(validCommand("ORD-1"))
	if !result.Ok {
		t.Fatalf("expected success, got %s", result.Error.Code)
	}
	if result.Value.Status != domainorder.StatusDraft || result.Value.Version != 0 {
		t.Fatalf("expected Draft at version 0")
	}
	if result.Value.Total.Amount() != 1000 || !result.Value.CanConfirm || !result.Value.CanCancel {
		t.Fatalf("unexpected DTO values")
	}
	if len(events.published) != 0 {
		t.Fatalf("expected no domain events on placement")
	}
}

// UT-ORD-022
func TestUT_ORD_022_PlaceOrderRejectsInvalidInput(t *testing.T) {
	service := newService(newMemRepo(), &stubInventory{}, &stubPayment{}, &stubEvents{})

	invalidID := service.PlaceOrder(orderdto.PlaceOrderCommand{OrderId: "", CustomerId: "C1", Lines: validCommand("X").Lines})
	if invalidID.Error.Code != "INVALID_ORDER_ID" || !invalidID.Error.IsDomain() {
		t.Fatalf("expected INVALID_ORDER_ID domain error")
	}
	invalidCustomer := service.PlaceOrder(orderdto.PlaceOrderCommand{OrderId: "O1", CustomerId: "", Lines: validCommand("X").Lines})
	if invalidCustomer.Error.Code != "INVALID_CUSTOMER_ID" {
		t.Fatalf("expected INVALID_CUSTOMER_ID")
	}
	invalidProduct := service.PlaceOrder(orderdto.PlaceOrderCommand{OrderId: "O1", CustomerId: "C1", Lines: []orderdto.PlaceOrderLineInput{{ProductId: "", Quantity: 1, UnitAmount: 10, Currency: sharedvo.CurrencyJPY}}})
	if invalidProduct.Error.Code != "INVALID_PRODUCT_ID" {
		t.Fatalf("expected INVALID_PRODUCT_ID")
	}
	invalidQuantity := service.PlaceOrder(orderdto.PlaceOrderCommand{OrderId: "O1", CustomerId: "C1", Lines: []orderdto.PlaceOrderLineInput{{ProductId: "P1", Quantity: 0, UnitAmount: 10, Currency: sharedvo.CurrencyJPY}}})
	if invalidQuantity.Error.Code != "INVALID_QUANTITY" {
		t.Fatalf("expected INVALID_QUANTITY")
	}
	invalidMoney := service.PlaceOrder(orderdto.PlaceOrderCommand{OrderId: "O1", CustomerId: "C1", Lines: []orderdto.PlaceOrderLineInput{{ProductId: "P1", Quantity: 1, UnitAmount: -1, Currency: sharedvo.CurrencyJPY}}})
	if invalidMoney.Error.Code != "INVALID_MONEY_AMOUNT" {
		t.Fatalf("expected INVALID_MONEY_AMOUNT")
	}
	emptyLines := service.PlaceOrder(orderdto.PlaceOrderCommand{OrderId: "O1", CustomerId: "C1"})
	if emptyLines.Error.Code != "EMPTY_ORDER_LINES" {
		t.Fatalf("expected EMPTY_ORDER_LINES")
	}
}

// UT-ORD-023
func TestUT_ORD_023_PlaceOrderSurfacesRepositoryError(t *testing.T) {
	repo := newMemRepo()
	repo.failSave = true
	service := newService(repo, &stubInventory{}, &stubPayment{}, &stubEvents{})
	result := service.PlaceOrder(validCommand("ORD-1"))
	if result.Error.Code != "REPOSITORY_ERROR" || !result.Error.IsInfrastructure() {
		t.Fatalf("expected REPOSITORY_ERROR infrastructure error")
	}
}

// UT-ORD-024
func TestUT_ORD_024_GetOrderBranches(t *testing.T) {
	repo := newMemRepo()
	service := newService(repo, &stubInventory{}, &stubPayment{}, &stubEvents{})
	if service.GetOrder("").Error.Code != "INVALID_ORDER_ID" {
		t.Fatalf("expected INVALID_ORDER_ID")
	}
	if service.GetOrder("NO-SUCH").Error.Code != "ORDER_NOT_FOUND" {
		t.Fatalf("expected ORDER_NOT_FOUND")
	}
	if !service.PlaceOrder(validCommand("ORD-1")).Ok {
		t.Fatalf("expected placement")
	}
	if service.GetOrder("ORD-1").Value.OrderId != "ORD-1" {
		t.Fatalf("expected existing order")
	}
	repo.data["ORD-HUGE"] = hugeOrder("ORD-HUGE", domainorder.StatusDraft, 0)
	if service.GetOrder("ORD-HUGE").Error.Code != "INVALID_MONEY_AMOUNT" {
		t.Fatalf("expected INVALID_MONEY_AMOUNT")
	}
}

// UT-ORD-025
func TestUT_ORD_025_ConfirmOrderPublishesEvent(t *testing.T) {
	repo := newMemRepo()
	events := &stubEvents{}
	service := newService(repo, &stubInventory{}, &stubPayment{}, events)
	if !service.PlaceOrder(validCommand("ORD-1")).Ok {
		t.Fatalf("expected placement")
	}
	result := service.ConfirmOrder("ORD-1")
	if !result.Ok || result.Value.Status != domainorder.StatusConfirmed || result.Value.CanConfirm {
		t.Fatalf("expected Confirmed DTO")
	}
	if len(events.published) != 1 || events.published[0].Type != domainorder.OrderConfirmedEvent {
		t.Fatalf("expected OrderConfirmedEvent publication")
	}
}

// UT-ORD-026
func TestUT_ORD_026_ConfirmOrderRejectsInvalidOrNonDraft(t *testing.T) {
	repo := newMemRepo()
	service := newService(repo, &stubInventory{}, &stubPayment{}, &stubEvents{})
	if service.ConfirmOrder("").Error.Code != "INVALID_ORDER_ID" {
		t.Fatalf("expected INVALID_ORDER_ID")
	}
	if service.ConfirmOrder("NO-SUCH").Error.Code != "ORDER_NOT_FOUND" {
		t.Fatalf("expected ORDER_NOT_FOUND")
	}
	if !service.PlaceOrder(validCommand("ORD-1")).Ok || !service.ConfirmOrder("ORD-1").Ok {
		t.Fatalf("expected confirm success")
	}
	if service.ConfirmOrder("ORD-1").Error.Code != "INVALID_ORDER_STATE" {
		t.Fatalf("expected INVALID_ORDER_STATE")
	}
}

// UT-ORD-040
func TestUT_ORD_040_ConfirmOrderCompensatesInventory(t *testing.T) {
	repo := newMemRepo()
	inventory := &stubInventory{}
	payment := &stubPayment{chargeErr: &shared.InfrastructureError{Code: "PAYMENT_DECLINED", Message: "declined"}}
	service := newService(repo, inventory, payment, &stubEvents{})
	if !service.PlaceOrder(validCommand("ORD-1")).Ok {
		t.Fatalf("expected placement")
	}
	result := service.ConfirmOrder("ORD-1")
	if result.Error.Code != "PAYMENT_DECLINED" {
		t.Fatalf("expected PAYMENT_DECLINED")
	}
	if !inventory.released {
		t.Fatalf("expected inventory release compensation")
	}
	if repo.data["ORD-1"].Status() != domainorder.StatusDraft {
		t.Fatalf("expected order to remain Draft")
	}
}

// UT-ORD-041
func TestUT_ORD_041_ConfirmOrderRefundsOnSaveFailure(t *testing.T) {
	base := newMemRepo()
	if !newService(base, &stubInventory{}, &stubPayment{}, &stubEvents{}).PlaceOrder(validCommand("ORD-1")).Ok {
		t.Fatalf("expected placement")
	}
	payment := &stubPayment{}
	service := newService(&failSaveRepo{base: base}, &stubInventory{}, payment, &stubEvents{})
	result := service.ConfirmOrder("ORD-1")
	if result.Error.Code != "REPOSITORY_ERROR" {
		t.Fatalf("expected REPOSITORY_ERROR")
	}
	if !payment.refunded {
		t.Fatalf("expected refund compensation")
	}
}

// UT-ORD-042
func TestUT_ORD_042_ConfirmOrderSurfacesPublishFailure(t *testing.T) {
	repo := newMemRepo()
	if !newService(repo, &stubInventory{}, &stubPayment{}, &stubEvents{}).PlaceOrder(validCommand("ORD-1")).Ok {
		t.Fatalf("expected placement")
	}
	service := newService(repo, &stubInventory{}, &stubPayment{}, &stubEvents{fail: true})
	if service.ConfirmOrder("ORD-1").Error.Code != "EVENT_PUBLISH_FAILED" {
		t.Fatalf("expected EVENT_PUBLISH_FAILED")
	}
}

// UT-ORD-043
func TestUT_ORD_043_CancelOrderCompensatesConfirmedOrder(t *testing.T) {
	repo := newMemRepo()
	inventory := &stubInventory{}
	payment := &stubPayment{}
	service := newService(repo, inventory, payment, &stubEvents{})
	if !service.PlaceOrder(validCommand("ORD-1")).Ok {
		t.Fatalf("expected placement")
	}
	cancelledDraft := service.CancelOrder("ORD-1")
	if !cancelledDraft.Ok || cancelledDraft.Value.Status != domainorder.StatusCancelled {
		t.Fatalf("expected Draft cancellation")
	}
	if !service.PlaceOrder(validCommand("ORD-2")).Ok || !service.ConfirmOrder("ORD-2").Ok {
		t.Fatalf("expected second order confirmation")
	}
	cancelledConfirmed := service.CancelOrder("ORD-2")
	if !cancelledConfirmed.Ok || cancelledConfirmed.Value.Status != domainorder.StatusCancelled || cancelledConfirmed.Value.CanCancel {
		t.Fatalf("expected Confirmed cancellation")
	}
	if !inventory.released || !payment.refunded {
		t.Fatalf("expected inventory release and refund")
	}
}

// UT-ORD-044
func TestUT_ORD_044_CancelOrderRejectsInvalidOrCancelled(t *testing.T) {
	repo := newMemRepo()
	service := newService(repo, &stubInventory{}, &stubPayment{}, &stubEvents{})
	if service.CancelOrder("").Error.Code != "INVALID_ORDER_ID" {
		t.Fatalf("expected INVALID_ORDER_ID")
	}
	if service.CancelOrder("NO-SUCH").Error.Code != "ORDER_NOT_FOUND" {
		t.Fatalf("expected ORDER_NOT_FOUND")
	}
	if !service.PlaceOrder(validCommand("ORD-1")).Ok || !service.CancelOrder("ORD-1").Ok {
		t.Fatalf("expected cancellation")
	}
	if service.CancelOrder("ORD-1").Error.Code != "INVALID_ORDER_STATE" {
		t.Fatalf("expected INVALID_ORDER_STATE")
	}
}

// UT-ORD-045
func TestUT_ORD_045_CancelOrderSurfacesCompensationFailures(t *testing.T) {
	repo := newMemRepo()
	if !newService(repo, &stubInventory{}, &stubPayment{}, &stubEvents{}).PlaceOrder(validCommand("ORD-1")).Ok {
		t.Fatalf("expected placement")
	}
	if !newService(repo, &stubInventory{}, &stubPayment{}, &stubEvents{}).ConfirmOrder("ORD-1").Ok {
		t.Fatalf("expected confirmation")
	}
	releaseFail := newService(repo, &stubInventory{releaseErr: &shared.InfrastructureError{Code: "EXTERNAL_TIMEOUT", Message: "release failed"}}, &stubPayment{}, &stubEvents{})
	if releaseFail.CancelOrder("ORD-1").Error.Code != "EXTERNAL_TIMEOUT" {
		t.Fatalf("expected release failure")
	}
	refundFail := newService(repo, &stubInventory{}, &stubPayment{refundErr: &shared.InfrastructureError{Code: "EXTERNAL_TIMEOUT", Message: "refund failed"}}, &stubEvents{})
	if refundFail.CancelOrder("ORD-1").Error.Code != "EXTERNAL_TIMEOUT" {
		t.Fatalf("expected refund failure")
	}
}

// UT-ORD-046
func TestUT_ORD_046_ConfirmOrderSurfacesReleaseCompensationFailure(t *testing.T) {
	repo := newMemRepo()
	if !newService(repo, &stubInventory{}, &stubPayment{}, &stubEvents{}).PlaceOrder(validCommand("ORD-1")).Ok {
		t.Fatalf("expected placement")
	}
	service := newService(
		repo,
		&stubInventory{releaseErr: &shared.InfrastructureError{Code: "EXTERNAL_TIMEOUT", Message: "release failed"}},
		&stubPayment{chargeErr: &shared.InfrastructureError{Code: "PAYMENT_DECLINED", Message: "declined"}},
		&stubEvents{},
	)
	if service.ConfirmOrder("ORD-1").Error.Code != "EXTERNAL_TIMEOUT" {
		t.Fatalf("expected release compensation failure")
	}
}

// UT-ORD-047
func TestUT_ORD_047_PlaceOrderSurfacesPublishFailure(t *testing.T) {
	service := newService(newMemRepo(), &stubInventory{}, &stubPayment{}, &stubEvents{fail: true})
	if service.PlaceOrder(validCommand("ORD-1")).Error.Code != "EVENT_PUBLISH_FAILED" {
		t.Fatalf("expected EVENT_PUBLISH_FAILED")
	}
}

// UT-ORD-048
func TestUT_ORD_048_ConfirmOrderSurfacesRefundCompensationFailure(t *testing.T) {
	base := newMemRepo()
	if !newService(base, &stubInventory{}, &stubPayment{}, &stubEvents{}).PlaceOrder(validCommand("ORD-1")).Ok {
		t.Fatalf("expected placement")
	}
	service := newService(
		&failSaveRepo{base: base},
		&stubInventory{},
		&stubPayment{refundErr: &shared.InfrastructureError{Code: "EXTERNAL_TIMEOUT", Message: "refund failed"}},
		&stubEvents{},
	)
	if service.ConfirmOrder("ORD-1").Error.Code != "EXTERNAL_TIMEOUT" {
		t.Fatalf("expected refund compensation failure")
	}
}

// UT-ORD-049
func TestUT_ORD_049_CancelOrderSurfacesSaveFailure(t *testing.T) {
	base := newMemRepo()
	if !newService(base, &stubInventory{}, &stubPayment{}, &stubEvents{}).PlaceOrder(validCommand("ORD-1")).Ok {
		t.Fatalf("expected placement")
	}
	service := newService(&failSaveRepo{base: base}, &stubInventory{}, &stubPayment{}, &stubEvents{})
	if service.CancelOrder("ORD-1").Error.Code != "REPOSITORY_ERROR" {
		t.Fatalf("expected REPOSITORY_ERROR")
	}
}

// UT-ORD-050
func TestUT_ORD_050_CancelOrderSurfacesPublishFailure(t *testing.T) {
	repo := newMemRepo()
	if !newService(repo, &stubInventory{}, &stubPayment{}, &stubEvents{}).PlaceOrder(validCommand("ORD-1")).Ok {
		t.Fatalf("expected placement")
	}
	service := newService(repo, &stubInventory{}, &stubPayment{}, &stubEvents{fail: true})
	if service.CancelOrder("ORD-1").Error.Code != "EVENT_PUBLISH_FAILED" {
		t.Fatalf("expected EVENT_PUBLISH_FAILED")
	}
}

// UT-ORD-055
func TestUT_ORD_055_ConfirmOrderSurfacesInventoryShortage(t *testing.T) {
	repo := newMemRepo()
	if !newService(repo, &stubInventory{}, &stubPayment{}, &stubEvents{}).PlaceOrder(validCommand("ORD-1")).Ok {
		t.Fatalf("expected placement")
	}
	service := newService(repo, &stubInventory{reserveErr: &shared.InfrastructureError{Code: "INSUFFICIENT_STOCK", Message: "short"}}, &stubPayment{}, &stubEvents{})
	if service.ConfirmOrder("ORD-1").Error.Code != "INSUFFICIENT_STOCK" {
		t.Fatalf("expected INSUFFICIENT_STOCK")
	}
}

// UT-ORD-056
func TestUT_ORD_056_CancelConfirmedOrderWithOverflow(t *testing.T) {
	repo := newMemRepo()
	repo.data["ORD-HUGE"] = hugeOrder("ORD-HUGE", domainorder.StatusConfirmed, 1)
	service := newService(repo, &stubInventory{}, &stubPayment{}, &stubEvents{})
	if service.CancelOrder("ORD-HUGE").Error.Code != "INVALID_MONEY_AMOUNT" {
		t.Fatalf("expected INVALID_MONEY_AMOUNT")
	}
}

// UT-ORD-057
func TestUT_ORD_057_GetOrderSurfacesReadFailure(t *testing.T) {
	repo := newMemRepo()
	repo.failFind = true
	service := newService(repo, &stubInventory{}, &stubPayment{}, &stubEvents{})
	if service.GetOrder("ORD-1").Error.Code != "REPOSITORY_ERROR" {
		t.Fatalf("expected REPOSITORY_ERROR")
	}
}

// UT-ORD-058
func TestUT_ORD_058_ConfirmOrderSurfacesReadFailure(t *testing.T) {
	repo := newMemRepo()
	repo.failFind = true
	service := newService(repo, &stubInventory{}, &stubPayment{}, &stubEvents{})
	if service.ConfirmOrder("ORD-1").Error.Code != "REPOSITORY_ERROR" {
		t.Fatalf("expected REPOSITORY_ERROR")
	}
}

// UT-ORD-059
func TestUT_ORD_059_CancelOrderSurfacesReadFailure(t *testing.T) {
	repo := newMemRepo()
	repo.failFind = true
	service := newService(repo, &stubInventory{}, &stubPayment{}, &stubEvents{})
	if service.CancelOrder("ORD-1").Error.Code != "REPOSITORY_ERROR" {
		t.Fatalf("expected REPOSITORY_ERROR")
	}
}

// UT-ORD-060
func TestUT_ORD_060_DtoContract(t *testing.T) {
	dto := orderdto.OrderSummaryDto{
		OrderId:    "ORD-1",
		CustomerId: "CUST-1",
		Status:     domainorder.StatusDraft,
		Version:    0,
		Total:      sharedvo.NewMoney(1000, sharedvo.CurrencyJPY).Value,
		CanConfirm: true,
		CanCancel:  true,
		Lines:      []orderdto.OrderLineDto{{ProductId: "P1", Quantity: 2, UnitPrice: sharedvo.NewMoney(500, sharedvo.CurrencyJPY).Value}},
	}
	if dto.Version != 0 || !dto.CanConfirm || !dto.CanCancel || len(dto.Lines) != 1 {
		t.Fatalf("unexpected DTO contract")
	}
}

// UT-ORD-064
func TestUT_ORD_064_ConfirmOrderRejectsOverflowTotal(t *testing.T) {
	repo := newMemRepo()
	repo.data["ORD-HUGE"] = hugeOrder("ORD-HUGE", domainorder.StatusDraft, 0)
	service := newService(repo, &stubInventory{}, &stubPayment{}, &stubEvents{})
	if service.ConfirmOrder("ORD-HUGE").Error.Code != "INVALID_MONEY_AMOUNT" {
		t.Fatalf("expected INVALID_MONEY_AMOUNT")
	}
}

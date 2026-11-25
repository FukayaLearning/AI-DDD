package ordercontroller_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os/exec"
	"strings"
	"testing"

	orderdto "example.com/ordering-go/internal/application/dtos/order"
	domainorder "example.com/ordering-go/internal/domain/entities/order"
	"example.com/ordering-go/internal/domain/shared"
	sharedvo "example.com/ordering-go/internal/domain/value_objects/shared"
	ordercontroller "example.com/ordering-go/internal/presentation/controllers/order"
	"example.com/ordering-go/internal/presentation/i18n"
	orderview "example.com/ordering-go/internal/presentation/views/order"
)

type mockOrderUseCases struct {
	placeRes   shared.Result[orderdto.OrderSummaryDto, shared.OrderError]
	confirmRes shared.Result[orderdto.OrderSummaryDto, shared.OrderError]
	cancelRes  shared.Result[orderdto.OrderSummaryDto, shared.OrderError]
	getRes     shared.Result[orderdto.OrderSummaryDto, shared.OrderError]
}

func (m *mockOrderUseCases) PlaceOrder(orderdto.PlaceOrderCommand) shared.Result[orderdto.OrderSummaryDto, shared.OrderError] {
	return m.placeRes
}
func (m *mockOrderUseCases) ConfirmOrder(string) shared.Result[orderdto.OrderSummaryDto, shared.OrderError] {
	return m.confirmRes
}
func (m *mockOrderUseCases) CancelOrder(string) shared.Result[orderdto.OrderSummaryDto, shared.OrderError] {
	return m.cancelRes
}
func (m *mockOrderUseCases) GetOrder(string) shared.Result[orderdto.OrderSummaryDto, shared.OrderError] {
	return m.getRes
}

type recordingUseCases struct {
	lastPlace orderdto.PlaceOrderCommand
	placeRes  shared.Result[orderdto.OrderSummaryDto, shared.OrderError]
}

func (m *recordingUseCases) PlaceOrder(cmd orderdto.PlaceOrderCommand) shared.Result[orderdto.OrderSummaryDto, shared.OrderError] {
	m.lastPlace = cmd
	return m.placeRes
}
func (m *recordingUseCases) ConfirmOrder(string) shared.Result[orderdto.OrderSummaryDto, shared.OrderError] {
	return shared.Failure[orderdto.OrderSummaryDto, shared.OrderError](shared.NewOrderErrorFromInfrastructure(shared.NewInfrastructureError("ORDER_NOT_FOUND", "missing")))
}
func (m *recordingUseCases) CancelOrder(string) shared.Result[orderdto.OrderSummaryDto, shared.OrderError] {
	return shared.Failure[orderdto.OrderSummaryDto, shared.OrderError](shared.NewOrderErrorFromInfrastructure(shared.NewInfrastructureError("ORDER_NOT_FOUND", "missing")))
}
func (m *recordingUseCases) GetOrder(string) shared.Result[orderdto.OrderSummaryDto, shared.OrderError] {
	return shared.Failure[orderdto.OrderSummaryDto, shared.OrderError](shared.NewOrderErrorFromInfrastructure(shared.NewInfrastructureError("ORDER_NOT_FOUND", "missing")))
}

func success(dto orderdto.OrderSummaryDto) shared.Result[orderdto.OrderSummaryDto, shared.OrderError] {
	return shared.Success[orderdto.OrderSummaryDto, shared.OrderError](dto)
}

func domainFailure(code, message string) shared.Result[orderdto.OrderSummaryDto, shared.OrderError] {
	return shared.Failure[orderdto.OrderSummaryDto, shared.OrderError](shared.NewOrderErrorFromDomain(shared.NewDomainError(code, message)))
}

func infraFailure(code, message string) shared.Result[orderdto.OrderSummaryDto, shared.OrderError] {
	return shared.Failure[orderdto.OrderSummaryDto, shared.OrderError](shared.NewOrderErrorFromInfrastructure(shared.NewInfrastructureError(code, message)))
}

func lineDto(productId string, quantity int, amount int64) orderdto.OrderLineDto {
	return orderdto.OrderLineDto{
		ProductId: productId,
		Quantity:  quantity,
		UnitPrice: sharedvo.NewMoney(amount, sharedvo.CurrencyJPY).Value,
	}
}

func draftDto() orderdto.OrderSummaryDto {
	return orderdto.OrderSummaryDto{
		OrderId:    "ORD-WEB-1",
		CustomerId: "CUST-9",
		Status:     domainorder.StatusDraft,
		Version:    0,
		Total:      sharedvo.NewMoney(2400, sharedvo.CurrencyJPY).Value,
		CanConfirm: true,
		CanCancel:  true,
		Lines:      []orderdto.OrderLineDto{lineDto("BOOK-A", 2, 1200)},
	}
}

func runBrowser(t *testing.T, actions []map[string]any) {
	t.Helper()
	raw, _ := json.Marshal(actions)
	if out, err := exec.Command("node", "../../../../scripts/browser_driver.mjs", string(raw)).CombinedOutput(); err != nil {
		t.Fatalf("browser test failed: %v\n%s", err, string(out))
	}
}

// UT-ORD-027
func TestUT_ORD_027_CreateOrderFormBranches(t *testing.T) {
	draft := draftDto()
	useCases := &mockOrderUseCases{
		placeRes: domainFailure("EMPTY_ORDER_LINES", "invalid lines"),
		getRes:   success(draft),
	}
	server := httptest.NewServer(ordercontroller.NewOrderWebHandler(useCases, i18n.EnMessages))
	defer server.Close()

	runBrowser(t, []map[string]any{
		{"type": "goto", "url": server.URL + "/"},
		{"type": "fill", "selector": "input[name='orderId']", "value": "ORD-WEB-1"},
		{"type": "fill", "selector": "input[name='customerId']", "value": "CUST-9"},
		{"type": "fill", "selector": "input[name='productId']", "value": "BOOK-A"},
		{"type": "click", "selector": "[data-testid='place-order-btn']"},
		{"type": "assertText", "selector": "[data-testid='error-banner']", "expected": "EMPTY_ORDER_LINES: Order must contain at least one line"},
	})

	useCases.placeRes = success(draft)
	runBrowser(t, []map[string]any{
		{"type": "goto", "url": server.URL + "/"},
		{"type": "fill", "selector": "input[name='orderId']", "value": "ORD-WEB-1"},
		{"type": "fill", "selector": "input[name='customerId']", "value": "CUST-9"},
		{"type": "fill", "selector": "input[name='productId']", "value": "BOOK-A"},
		{"type": "click", "selector": "[data-testid='place-order-btn']"},
		{"type": "assertText", "selector": "[data-testid='order-status']", "expected": "Draft"},
		{"type": "assertText", "selector": "[data-testid='order-total']", "expected": "2400 JPY"},
		{"type": "assertDisabled", "selector": "[data-testid='confirm-btn']", "expected": false},
	})
}

// UT-ORD-028
func TestUT_ORD_028_ConfirmActionBranches(t *testing.T) {
	draft := draftDto()
	confirmed := draft
	confirmed.Status = domainorder.StatusConfirmed
	confirmed.Version = 1
	confirmed.CanConfirm = false

	useCases := &mockOrderUseCases{getRes: success(draft), confirmRes: infraFailure("INSUFFICIENT_STOCK", "out of stock")}
	server := httptest.NewServer(ordercontroller.NewOrderWebHandler(useCases, i18n.EnMessages))
	defer server.Close()

	runBrowser(t, []map[string]any{
		{"type": "goto", "url": server.URL + "/orders/ORD-WEB-1"},
		{"type": "click", "selector": "[data-testid='confirm-btn']"},
		{"type": "assertText", "selector": "[data-testid='error-banner']", "expected": "INSUFFICIENT_STOCK: Insufficient stock"},
	})

	useCases.confirmRes = success(confirmed)
	useCases.getRes = success(draft)
	runBrowser(t, []map[string]any{
		{"type": "goto", "url": server.URL + "/orders/ORD-WEB-1"},
		{"type": "click", "selector": "[data-testid='confirm-btn']"},
		{"type": "assertText", "selector": "[data-testid='order-status']", "expected": "Confirmed"},
		{"type": "assertDisabled", "selector": "[data-testid='confirm-btn']", "expected": true},
	})
}

// UT-ORD-029
func TestUT_ORD_029_CancelActionBranches(t *testing.T) {
	draft := draftDto()
	confirmed := draft
	confirmed.Status = domainorder.StatusConfirmed
	confirmed.Version = 1
	confirmed.CanConfirm = false
	cancelled := confirmed
	cancelled.Status = domainorder.StatusCancelled
	cancelled.Version = 2
	cancelled.CanCancel = false

	useCases := &mockOrderUseCases{getRes: success(confirmed), cancelRes: infraFailure("REPOSITORY_ERROR", "db busy")}
	server := httptest.NewServer(ordercontroller.NewOrderWebHandler(useCases, i18n.EnMessages))
	defer server.Close()

	runBrowser(t, []map[string]any{
		{"type": "goto", "url": server.URL + "/orders/ORD-WEB-1"},
		{"type": "click", "selector": "[data-testid='cancel-btn']"},
		{"type": "assertText", "selector": "[data-testid='error-banner']", "expected": "REPOSITORY_ERROR: Failed to access order storage"},
	})

	useCases.cancelRes = success(cancelled)
	useCases.getRes = success(confirmed)
	runBrowser(t, []map[string]any{
		{"type": "goto", "url": server.URL + "/orders/ORD-WEB-1"},
		{"type": "click", "selector": "[data-testid='cancel-btn']"},
		{"type": "assertText", "selector": "[data-testid='order-status']", "expected": "Cancelled"},
		{"type": "assertDisabled", "selector": "[data-testid='confirm-btn']", "expected": true},
		{"type": "assertDisabled", "selector": "[data-testid='cancel-btn']", "expected": true},
	})
}

// UT-ORD-030
func TestUT_ORD_030_DetailAndRouteBranches(t *testing.T) {
	if localized := orderview.LocalizeError(i18n.EnMessages, nil); localized != "" {
		t.Fatalf("expected empty localization for a nil error")
	}
	draft := draftDto()
	useCases := &mockOrderUseCases{getRes: success(draft)}
	server := httptest.NewServer(ordercontroller.NewOrderWebHandler(useCases, i18n.EnMessages))
	defer server.Close()

	runBrowser(t, []map[string]any{
		{"type": "goto", "url": server.URL + "/orders/ORD-WEB-1"},
		{"type": "assertText", "selector": "[data-testid='customer-id']", "expected": "CUST-9"},
	})

	useCases.getRes = infraFailure("ORDER_NOT_FOUND", "missing")
	runBrowser(t, []map[string]any{
		{"type": "goto", "url": server.URL + "/orders/UNKNOWN"},
		{"type": "assertText", "selector": "[data-testid='error-banner']", "expected": "ORDER_NOT_FOUND: Order not found"},
		{"type": "goto", "url": server.URL + "/not-exist"},
		{"type": "assertText", "selector": "[data-testid='not-found']", "expected": "Page Not Found"},
	})

	useCases.getRes = domainFailure("UNKNOWN_CODE", "raw fallback")
	runBrowser(t, []map[string]any{
		{"type": "goto", "url": server.URL + "/orders/ORD-WEB-1"},
		{"type": "assertText", "selector": "[data-testid='error-banner']", "expected": "UNKNOWN_CODE: raw fallback"},
	})

	useCases.confirmRes = infraFailure("ORDER_NOT_FOUND", "missing")
	useCases.cancelRes = infraFailure("ORDER_NOT_FOUND", "missing")
	useCases.getRes = infraFailure("ORDER_NOT_FOUND", "missing")
	for _, request := range []struct{ method, path string }{
		{http.MethodPost, "/orders/UNKNOWN/confirm"},
		{http.MethodPost, "/orders/UNKNOWN/cancel"},
		{http.MethodPost, "/unknown"},
		{http.MethodPut, "/"},
	} {
		req, _ := http.NewRequest(request.method, server.URL+request.path, nil)
		resp, err := http.DefaultClient.Do(req)
		if err != nil || resp.StatusCode != http.StatusNotFound {
			t.Fatalf("expected 404 for %s %s", request.method, request.path)
		}
		_ = resp.Body.Close()
	}

	recorder := &recordingUseCases{placeRes: domainFailure("INVALID_QUANTITY", "missing fields")}
	recordingServer := httptest.NewServer(ordercontroller.NewOrderWebHandler(recorder, i18n.EnMessages))
	defer recordingServer.Close()

	cases := []struct {
		body       string
		wantQty    int
		wantAmount int64
		wantCurr   sharedvo.Currency
		wantLines  int
	}{
		{body: "productId=BOOK-A", wantQty: 0, wantAmount: -1, wantCurr: "", wantLines: 1},
		{body: "quantity=abc&unitAmount=xyz&currency=BAD", wantQty: 0, wantAmount: -1, wantCurr: "BAD", wantLines: 1},
		{body: "", wantQty: 0, wantAmount: 0, wantCurr: "", wantLines: 0},
	}
	for _, testCase := range cases {
		resp, err := http.Post(recordingServer.URL+"/orders", "application/x-www-form-urlencoded", strings.NewReader(testCase.body))
		if err != nil {
			t.Fatalf("request failed: %v", err)
		}
		if resp.StatusCode != http.StatusUnprocessableEntity {
			t.Fatalf("expected 422 for %q, got %d", testCase.body, resp.StatusCode)
		}
		_ = resp.Body.Close()
		if len(recorder.lastPlace.Lines) != testCase.wantLines {
			t.Fatalf("expected %d parsed lines for %q, got %d", testCase.wantLines, testCase.body, len(recorder.lastPlace.Lines))
		}
		if testCase.wantLines == 1 {
			parsed := recorder.lastPlace.Lines[0]
			if parsed.Quantity != testCase.wantQty || parsed.UnitAmount != testCase.wantAmount || parsed.Currency != testCase.wantCurr {
				t.Fatalf("unexpected parsed line for %q: %+v", testCase.body, parsed)
			}
		}
	}

	malformed, err := http.Post(recordingServer.URL+"/orders", "application/x-www-form-urlencoded", strings.NewReader("%zz"))
	if err != nil {
		t.Fatalf("malformed request failed: %v", err)
	}
	if malformed.StatusCode != http.StatusUnprocessableEntity {
		t.Fatalf("expected 422 for malformed form data, got %d", malformed.StatusCode)
	}
	_ = malformed.Body.Close()
}

// UT-ORD-031
func TestUT_ORD_031_LocalizedCatalogs(t *testing.T) {
	draft := draftDto()
	useCases := &mockOrderUseCases{getRes: success(draft)}
	for _, messages := range []i18n.OrderMessages{i18n.JaMessages, i18n.EnMessages} {
		server := httptest.NewServer(ordercontroller.NewOrderWebHandler(useCases, messages))
		runBrowser(t, []map[string]any{
			{"type": "goto", "url": server.URL + "/"},
			{"type": "assertAttr", "selector": "html", "attr": "lang", "expected": messages.Locale},
			{"type": "assertText", "selector": "h1", "expected": messages.PlaceOrderTitle},
			{"type": "assertText", "selector": "[data-testid='place-order-btn']", "expected": messages.PlaceOrderButton},
			{"type": "goto", "url": server.URL + "/orders/ORD-WEB-1"},
			{"type": "assertAttr", "selector": "html", "attr": "lang", "expected": messages.Locale},
			{"type": "assertText", "selector": "[data-testid='confirm-btn']", "expected": messages.ConfirmButton},
			{"type": "assertText", "selector": "[data-testid='cancel-btn']", "expected": messages.CancelButton},
			{"type": "goto", "url": server.URL + "/not-exist"},
			{"type": "assertText", "selector": "[data-testid='not-found']", "expected": messages.NotFoundBody},
		})
		server.Close()
	}
}

// UT-ORD-051
func TestUT_ORD_051_MultiLineForm(t *testing.T) {
	multi := orderdto.OrderSummaryDto{
		OrderId:    "ORD-WEB-2",
		CustomerId: "CUST-9",
		Status:     domainorder.StatusDraft,
		Version:    0,
		Total:      sharedvo.NewMoney(4000, sharedvo.CurrencyJPY).Value,
		CanConfirm: true,
		CanCancel:  true,
		Lines: []orderdto.OrderLineDto{
			lineDto("BOOK-A", 1, 1000),
			lineDto("BOOK-B", 2, 1500),
		},
	}
	useCases := &mockOrderUseCases{placeRes: success(multi), getRes: success(multi)}
	server := httptest.NewServer(ordercontroller.NewOrderWebHandler(useCases, i18n.EnMessages))
	defer server.Close()

	runBrowser(t, []map[string]any{
		{"type": "goto", "url": server.URL + "/"},
		{"type": "fill", "selector": "input[name='orderId']", "value": "ORD-WEB-2"},
		{"type": "fill", "selector": "input[name='customerId']", "value": "CUST-9"},
		{"type": "fill", "selector": "#order-lines .order-line:nth-child(1) input[name='productId']", "value": "BOOK-A"},
		{"type": "clickNoWait", "selector": "[data-testid='add-line-btn']"},
		{"type": "assertCount", "selector": "#order-lines .order-line", "expected": 2},
		{"type": "fill", "selector": "#order-lines .order-line:nth-child(2) input[name='productId']", "value": "BOOK-B"},
		{"type": "fill", "selector": "#order-lines .order-line:nth-child(2) input[name='quantity']", "value": "2"},
		{"type": "fill", "selector": "#order-lines .order-line:nth-child(2) input[name='unitAmount']", "value": "1500"},
		{"type": "click", "selector": "[data-testid='place-order-btn']"},
		{"type": "assertContains", "selector": "[data-testid='order-lines']", "expected": "BOOK-A"},
		{"type": "assertContains", "selector": "[data-testid='order-lines']", "expected": "BOOK-B"},
	})

	runBrowser(t, []map[string]any{
		{"type": "goto", "url": server.URL + "/"},
		{"type": "clickNoWait", "selector": "[data-testid='add-line-btn']"},
		{"type": "clickNoWait", "selector": "[data-testid='add-line-btn']"},
		{"type": "clickNoWait", "selector": "[data-testid='add-line-btn']"},
		{"type": "clickNoWait", "selector": "[data-testid='add-line-btn']"},
		{"type": "clickNoWait", "selector": "[data-testid='add-line-btn']"},
		{"type": "clickNoWait", "selector": "[data-testid='add-line-btn']"},
		{"type": "assertCount", "selector": "#order-lines .order-line", "expected": 5},
	})
}

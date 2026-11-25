package orderrepo_test

import (
	"encoding/json"
	"errors"
	"os"
	"strings"
	"testing"

	domainorder "example.com/ordering-go/internal/domain/entities/order"
	ordervo "example.com/ordering-go/internal/domain/value_objects/order"
	sharedvo "example.com/ordering-go/internal/domain/value_objects/shared"
	ordermapper "example.com/ordering-go/internal/infrastructure/mappers/order"
	orderrepo "example.com/ordering-go/internal/infrastructure/repositories/order"
)

type mockKv struct {
	data   map[string][]byte
	putErr error
	getErr error
}

func (m *mockKv) Put(key string, payload []byte) error {
	if m.putErr != nil {
		return m.putErr
	}
	m.data[key] = payload
	return nil
}

func (m *mockKv) Get(key string) ([]byte, error) {
	if m.getErr != nil {
		return nil, m.getErr
	}
	value, ok := m.data[key]
	if !ok {
		return nil, os.ErrNotExist
	}
	return value, nil
}

func sampleOrder() domainorder.Order {
	return domainorder.NewOrder(
		sharedvo.NewOrderId("ORD-100").Value,
		sharedvo.NewCustomerId("CUST-1").Value,
		[]domainorder.OrderLine{
			domainorder.NewOrderLine(
				sharedvo.NewProductId("PROD-1").Value,
				ordervo.NewQuantity(3).Value,
				sharedvo.NewMoney(200, sharedvo.CurrencyJPY).Value,
			),
		},
	).Value
}

// UT-ORD-014
func TestUT_ORD_014_MapperRoundtripAndValidation(t *testing.T) {
	order := sampleOrder()
	record := ordermapper.ToOrderRecord(order)
	if record.Version != 0 {
		t.Fatalf("expected version 0")
	}
	payload, _ := json.Marshal(record)
	if strings.Contains(string(payload), "events") {
		t.Fatalf("mapper must not persist transient domain events")
	}
	if !ordermapper.FromOrderRecord(record).Ok {
		t.Fatalf("expected valid roundtrip")
	}

	legacyJSON := `{"id":"ORD-100","customerId":"CUST-1","status":"Draft","lines":[{"productId":"PROD-1","quantity":3,"unitAmount":200,"currency":"JPY"}]}`
	var legacy ordermapper.OrderRecord
	if err := json.Unmarshal([]byte(legacyJSON), &legacy); err != nil {
		t.Fatalf("legacy unmarshal failed: %v", err)
	}
	if legacy.Version != 0 || !ordermapper.FromOrderRecord(legacy).Ok {
		t.Fatalf("expected legacy records to default to version 0")
	}

	invalidID := record
	invalidID.ID = ""
	if ordermapper.FromOrderRecord(invalidID).Error.Code != "REPOSITORY_ERROR" {
		t.Fatalf("expected REPOSITORY_ERROR for invalid id")
	}
	invalidCustomer := record
	invalidCustomer.CustomerID = ""
	if ordermapper.FromOrderRecord(invalidCustomer).Error.Code != "REPOSITORY_ERROR" {
		t.Fatalf("expected REPOSITORY_ERROR for invalid customer")
	}
	invalidProduct := record
	invalidProduct.Lines = []ordermapper.OrderLineRecord{{ProductID: "", Quantity: 1, UnitAmount: 100, Currency: sharedvo.CurrencyJPY}}
	if ordermapper.FromOrderRecord(invalidProduct).Error.Code != "REPOSITORY_ERROR" {
		t.Fatalf("expected REPOSITORY_ERROR for invalid product")
	}
	invalidQuantity := record
	invalidQuantity.Lines = []ordermapper.OrderLineRecord{{ProductID: "P1", Quantity: 0, UnitAmount: 100, Currency: sharedvo.CurrencyJPY}}
	if ordermapper.FromOrderRecord(invalidQuantity).Error.Code != "REPOSITORY_ERROR" {
		t.Fatalf("expected REPOSITORY_ERROR for invalid quantity")
	}
	invalidAmount := record
	invalidAmount.Lines = []ordermapper.OrderLineRecord{{ProductID: "P1", Quantity: 1, UnitAmount: -5, Currency: sharedvo.CurrencyJPY}}
	if ordermapper.FromOrderRecord(invalidAmount).Error.Code != "REPOSITORY_ERROR" {
		t.Fatalf("expected REPOSITORY_ERROR for invalid amount")
	}
	emptyLines := record
	emptyLines.Lines = nil
	if ordermapper.FromOrderRecord(emptyLines).Error.Code != "REPOSITORY_ERROR" {
		t.Fatalf("expected REPOSITORY_ERROR for empty lines")
	}
	invalidVersion := record
	invalidVersion.Version = -1
	if ordermapper.FromOrderRecord(invalidVersion).Error.Code != "REPOSITORY_ERROR" {
		t.Fatalf("expected REPOSITORY_ERROR for negative version")
	}
	invalidStatus := record
	invalidStatus.Status = domainorder.OrderStatus("Unknown")
	if ordermapper.FromOrderRecord(invalidStatus).Error.Code != "REPOSITORY_ERROR" {
		t.Fatalf("expected REPOSITORY_ERROR for unknown status")
	}
}

// UT-ORD-015
func TestUT_ORD_015_RepositorySavesAndFinds(t *testing.T) {
	order := sampleOrder()
	kv := &mockKv{data: map[string][]byte{}}
	repo := orderrepo.NewDriverOrderRepository(kv)
	if !repo.Save(order).Ok {
		t.Fatalf("expected save success")
	}
	var stored ordermapper.OrderRecord
	if err := json.Unmarshal(kv.data["ORD-100"], &stored); err != nil {
		t.Fatalf("stored payload unmarshal failed: %v", err)
	}
	if stored.Version != 1 {
		t.Fatalf("expected persisted version 1")
	}
	found := repo.FindById(order.ID())
	if !found.Ok || found.Value.Version() != 1 {
		t.Fatalf("expected find by id with version 1")
	}
	if repo.FindById(sharedvo.NewOrderId("NONE").Value).Error.Code != "ORDER_NOT_FOUND" {
		t.Fatalf("expected ORDER_NOT_FOUND")
	}
}

// UT-ORD-016
func TestUT_ORD_016_RepositoryDriverFailures(t *testing.T) {
	order := sampleOrder()
	broken := &mockKv{data: map[string][]byte{}, getErr: errors.New("disk error"), putErr: errors.New("disk full")}
	repo := orderrepo.NewDriverOrderRepository(broken)
	if repo.Save(order).Error.Code != "REPOSITORY_ERROR" {
		t.Fatalf("expected REPOSITORY_ERROR on save")
	}
	if repo.FindById(order.ID()).Error.Code != "REPOSITORY_ERROR" {
		t.Fatalf("expected REPOSITORY_ERROR on find")
	}

	corrupt := &mockKv{data: map[string][]byte{"ORD-100": []byte("{bad-json")}}
	corruptRepo := orderrepo.NewDriverOrderRepository(corrupt)
	if corruptRepo.Save(order).Error.Code != "REPOSITORY_ERROR" {
		t.Fatalf("expected REPOSITORY_ERROR on corrupted save lookup")
	}
	if corruptRepo.FindById(order.ID()).Error.Code != "REPOSITORY_ERROR" {
		t.Fatalf("expected REPOSITORY_ERROR on corrupted find")
	}
}

// UT-ORD-066
func TestUT_ORD_066_RepositoryRejectsStaleVersion(t *testing.T) {
	order := sampleOrder()
	kv := &mockKv{data: map[string][]byte{}}
	repo := orderrepo.NewDriverOrderRepository(kv)
	if !repo.Save(order).Ok {
		t.Fatalf("expected save success")
	}
	stale := domainorder.RehydrateOrder(
		order.ID(),
		order.CustomerID(),
		order.Lines(),
		domainorder.StatusDraft,
		0,
	).Value
	if repo.Save(stale).Error.Code != "CONFLICT" {
		t.Fatalf("expected CONFLICT for stale version")
	}
}

// UT-ORD-067
func TestUT_ORD_067_RepositoryTreatsLegacyRecordsAsVersionZero(t *testing.T) {
	legacyJSON := `{"id":"ORD-100","customerId":"CUST-1","status":"Draft","lines":[{"productId":"PROD-1","quantity":3,"unitAmount":200,"currency":"JPY"}]}`
	kv := &mockKv{data: map[string][]byte{"ORD-100": []byte(legacyJSON)}}
	repo := orderrepo.NewDriverOrderRepository(kv)
	if !repo.Save(sampleOrder()).Ok {
		t.Fatalf("expected save success")
	}
	var stored ordermapper.OrderRecord
	if err := json.Unmarshal(kv.data["ORD-100"], &stored); err != nil {
		t.Fatalf("stored payload unmarshal failed: %v", err)
	}
	if stored.Version != 1 {
		t.Fatalf("expected legacy record to be upgraded to version 1")
	}
}

// UT-ORD-068
func TestUT_ORD_068_RepositoryReportsPutFailureAfterNewKeyLookup(t *testing.T) {
	kv := &mockKv{data: map[string][]byte{}, putErr: errors.New("disk full")}
	repo := orderrepo.NewDriverOrderRepository(kv)
	if repo.Save(sampleOrder()).Error.Code != "REPOSITORY_ERROR" {
		t.Fatalf("expected REPOSITORY_ERROR on put failure")
	}
}

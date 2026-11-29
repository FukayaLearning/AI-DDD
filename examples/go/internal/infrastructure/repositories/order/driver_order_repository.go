package orderrepo

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"

	domainorder "example.com/ordering-go/internal/domain/entities/order"
	"example.com/ordering-go/internal/domain/shared"
	sharedvo "example.com/ordering-go/internal/domain/value_objects/shared"
	"example.com/ordering-go/internal/infrastructure/drivers/kv"
	ordermapper "example.com/ordering-go/internal/infrastructure/mappers/order"
)

type DriverOrderRepository struct {
	driver kv.KeyValueStorageDriver
}

func NewDriverOrderRepository(driver kv.KeyValueStorageDriver) *DriverOrderRepository {
	return &DriverOrderRepository{driver: driver}
}

func repositoryError(message string) shared.Result[struct{}, shared.InfrastructureError] {
	return shared.Failure[struct{}, shared.InfrastructureError](
		shared.NewInfrastructureError("REPOSITORY_ERROR", message),
	)
}

func (r *DriverOrderRepository) Save(order domainorder.Order) shared.Result[struct{}, shared.InfrastructureError] {
	raw, err := r.driver.Get(order.ID().Value())
	var existing *ordermapper.OrderRecord
	if err != nil {
		if !errors.Is(err, os.ErrNotExist) {
			return repositoryError("Failed to read order before save")
		}
	} else {
		var record ordermapper.OrderRecord
		if unmarshalErr := json.Unmarshal(raw, &record); unmarshalErr != nil {
			return repositoryError("Corrupted order payload in storage")
		}
		existing = &record
	}

	if existing != nil && existing.Version != order.Version() {
		return shared.Failure[struct{}, shared.InfrastructureError](
			shared.NewInfrastructureError("CONFLICT", fmt.Sprintf("Version conflict: expected %d, found %d", order.Version(), existing.Version)),
		)
	}

	next := ordermapper.ToOrderRecord(order)
	next.Version = order.Version() + 1
	payload, _ := json.Marshal(next)
	if putErr := r.driver.Put(order.ID().Value(), payload); putErr != nil {
		return repositoryError("Failed to save order")
	}
	return shared.Success[struct{}, shared.InfrastructureError](struct{}{})
}

func (r *DriverOrderRepository) FindById(orderId sharedvo.OrderId) shared.Result[domainorder.Order, shared.InfrastructureError] {
	raw, err := r.driver.Get(orderId.Value())
	if err != nil {
		if errors.Is(err, os.ErrNotExist) {
			return shared.Failure[domainorder.Order, shared.InfrastructureError](
				shared.NewInfrastructureError("ORDER_NOT_FOUND", "Order not found"),
			)
		}
		return shared.Failure[domainorder.Order, shared.InfrastructureError](
			shared.NewInfrastructureError("REPOSITORY_ERROR", "Failed to read order"),
		)
	}
	var record ordermapper.OrderRecord
	if unmarshalErr := json.Unmarshal(raw, &record); unmarshalErr != nil {
		return shared.Failure[domainorder.Order, shared.InfrastructureError](
			shared.NewInfrastructureError("REPOSITORY_ERROR", "Corrupted order payload in storage"),
		)
	}
	return ordermapper.FromOrderRecord(record)
}

package inventoryport

import (
	"example.com/ordering-go/internal/domain/shared"
	sharedvo "example.com/ordering-go/internal/domain/value_objects/shared"
)

// ReserveStockItem is the ACL DTO passed to the inventory context.
// The aggregate's internal OrderLine collection is never handed across the boundary.
type ReserveStockItem struct {
	ProductID string
	Quantity  int
}

type InventoryPort interface {
	ReserveStock(orderId sharedvo.OrderId, items []ReserveStockItem) shared.Result[struct{}, shared.InfrastructureError]
	ReleaseStock(orderId sharedvo.OrderId, items []ReserveStockItem) shared.Result[struct{}, shared.InfrastructureError]
}

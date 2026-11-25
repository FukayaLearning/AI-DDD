package inventorygw

import (
	"encoding/json"
	"io"
	"net/http"
	"strings"

	inventoryport "example.com/ordering-go/internal/application/ports/inventory"
	"example.com/ordering-go/internal/domain/shared"
	sharedvo "example.com/ordering-go/internal/domain/value_objects/shared"
	httpdrv "example.com/ordering-go/internal/infrastructure/drivers/http"
)

func MapInventoryHttpStatus(status int) shared.Result[struct{}, shared.InfrastructureError] {
	if status == http.StatusOK {
		return shared.Success[struct{}, shared.InfrastructureError](struct{}{})
	}
	if status == http.StatusConflict {
		return shared.Failure[struct{}, shared.InfrastructureError](
			shared.NewInfrastructureError("INSUFFICIENT_STOCK", "Requested inventory is unavailable"),
		)
	}
	return shared.Failure[struct{}, shared.InfrastructureError](
		shared.NewInfrastructureError("EXTERNAL_TIMEOUT", "Inventory service error"),
	)
}

func MapInventoryReleaseStatus(status int) shared.Result[struct{}, shared.InfrastructureError] {
	if status == http.StatusOK {
		return shared.Success[struct{}, shared.InfrastructureError](struct{}{})
	}
	return shared.Failure[struct{}, shared.InfrastructureError](
		shared.NewInfrastructureError("EXTERNAL_TIMEOUT", "Inventory release error"),
	)
}

type InventoryGateway struct {
	driver      httpdrv.HttpJsonDriver
	endpointURL string
	releaseURL  string
}

func deriveReleaseURL(endpointURL string) string {
	if strings.HasSuffix(endpointURL, "/reserve") {
		return strings.TrimSuffix(endpointURL, "/reserve") + "/release"
	}
	return endpointURL
}

func NewInventoryGateway(driver httpdrv.HttpJsonDriver, endpointURL string) *InventoryGateway {
	return &InventoryGateway{driver: driver, endpointURL: endpointURL, releaseURL: deriveReleaseURL(endpointURL)}
}

type stockRequestItem struct {
	ProductID string `json:"productId"`
	Quantity  int    `json:"quantity"`
}

func (g *InventoryGateway) post(url string, orderId sharedvo.OrderId, items []inventoryport.ReserveStockItem) (*http.Response, error) {
	bodyItems := make([]stockRequestItem, len(items))
	for i, item := range items {
		bodyItems[i] = stockRequestItem{ProductID: item.ProductID, Quantity: item.Quantity}
	}
	body, _ := json.Marshal(map[string]any{"orderId": orderId.Value(), "items": bodyItems})
	return g.driver.PostJson(url, string(body))
}

func (g *InventoryGateway) ReserveStock(orderId sharedvo.OrderId, items []inventoryport.ReserveStockItem) shared.Result[struct{}, shared.InfrastructureError] {
	resp, err := g.post(g.endpointURL, orderId, items)
	if err != nil {
		return shared.Failure[struct{}, shared.InfrastructureError](
			shared.NewInfrastructureError("EXTERNAL_TIMEOUT", "Inventory service timed out"),
		)
	}
	defer resp.Body.Close()
	_, _ = io.ReadAll(resp.Body)
	return MapInventoryHttpStatus(resp.StatusCode)
}

func (g *InventoryGateway) ReleaseStock(orderId sharedvo.OrderId, items []inventoryport.ReserveStockItem) shared.Result[struct{}, shared.InfrastructureError] {
	resp, err := g.post(g.releaseURL, orderId, items)
	if err != nil {
		return shared.Failure[struct{}, shared.InfrastructureError](
			shared.NewInfrastructureError("EXTERNAL_TIMEOUT", "Inventory release request timed out"),
		)
	}
	defer resp.Body.Close()
	_, _ = io.ReadAll(resp.Body)
	return MapInventoryReleaseStatus(resp.StatusCode)
}

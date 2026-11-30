package ordersvc

import (
	orderdto "example.com/ordering-go/internal/application/dtos/order"
	eventsport "example.com/ordering-go/internal/application/ports/events"
	inventoryport "example.com/ordering-go/internal/application/ports/inventory"
	paymentport "example.com/ordering-go/internal/application/ports/payment"
	domainorder "example.com/ordering-go/internal/domain/entities/order"
	orderrepo "example.com/ordering-go/internal/domain/repositories/order"
	"example.com/ordering-go/internal/domain/shared"
	ordervo "example.com/ordering-go/internal/domain/value_objects/order"
	sharedvo "example.com/ordering-go/internal/domain/value_objects/shared"
)

type OrderApplicationService struct {
	orders    orderrepo.OrderRepository
	inventory inventoryport.InventoryPort
	payment   paymentport.PaymentPort
	events    eventsport.DomainEventPublisher
}

func NewOrderApplicationService(
	orders orderrepo.OrderRepository,
	inventory inventoryport.InventoryPort,
	payment paymentport.PaymentPort,
	events eventsport.DomainEventPublisher,
) *OrderApplicationService {
	return &OrderApplicationService{orders: orders, inventory: inventory, payment: payment, events: events}
}

func domainFailure(err shared.DomainError) shared.Result[orderdto.OrderSummaryDto, shared.OrderError] {
	return shared.Failure[orderdto.OrderSummaryDto, shared.OrderError](shared.NewOrderErrorFromDomain(err))
}

func infrastructureFailure(err shared.InfrastructureError) shared.Result[orderdto.OrderSummaryDto, shared.OrderError] {
	return shared.Failure[orderdto.OrderSummaryDto, shared.OrderError](shared.NewOrderErrorFromInfrastructure(err))
}

func toDto(order domainorder.Order) shared.Result[orderdto.OrderSummaryDto, shared.OrderError] {
	total := order.TotalAmount()
	if !total.Ok {
		return domainFailure(*total.Error)
	}
	lines := make([]orderdto.OrderLineDto, len(order.Lines()))
	for i, line := range order.Lines() {
		lines[i] = orderdto.OrderLineDto{
			ProductId: line.ProductID().Value(),
			Quantity:  line.Quantity().Value(),
			UnitPrice: line.UnitPrice(),
		}
	}
	return shared.Success[orderdto.OrderSummaryDto, shared.OrderError](orderdto.OrderSummaryDto{
		OrderId:    order.ID().Value(),
		CustomerId: order.CustomerID().Value(),
		Status:     order.Status(),
		Version:    order.Version(),
		Total:      total.Value,
		CanConfirm: order.CanConfirm(),
		CanCancel:  order.CanCancel(),
		Lines:      lines,
	})
}

func toReserveItems(lines []domainorder.OrderLine) []inventoryport.ReserveStockItem {
	items := make([]inventoryport.ReserveStockItem, len(lines))
	for i, line := range lines {
		items[i] = inventoryport.ReserveStockItem{
			ProductID: line.ProductID().Value(),
			Quantity:  line.Quantity().Value(),
		}
	}
	return items
}

// @implements REQ-ORD-001
func (s *OrderApplicationService) PlaceOrder(cmd orderdto.PlaceOrderCommand) shared.Result[orderdto.OrderSummaryDto, shared.OrderError] {
	idRes := sharedvo.NewOrderId(cmd.OrderId)
	if !idRes.Ok {
		return domainFailure(*idRes.Error)
	}
	customerRes := sharedvo.NewCustomerId(cmd.CustomerId)
	if !customerRes.Ok {
		return domainFailure(*customerRes.Error)
	}
	built := make([]domainorder.OrderLine, 0, len(cmd.Lines))
	for _, item := range cmd.Lines {
		productRes := sharedvo.NewProductId(item.ProductId)
		if !productRes.Ok {
			return domainFailure(*productRes.Error)
		}
		quantityRes := ordervo.NewQuantity(item.Quantity)
		if !quantityRes.Ok {
			return domainFailure(*quantityRes.Error)
		}
		moneyRes := sharedvo.NewMoney(item.UnitAmount, item.Currency)
		if !moneyRes.Ok {
			return domainFailure(*moneyRes.Error)
		}
		built = append(built, domainorder.NewOrderLine(productRes.Value, quantityRes.Value, moneyRes.Value))
	}
	orderRes := domainorder.NewOrder(idRes.Value, customerRes.Value, built)
	if !orderRes.Ok {
		return domainFailure(*orderRes.Error)
	}
	order := orderRes.Value
	if saveRes := s.orders.Save(order); !saveRes.Ok {
		return infrastructureFailure(*saveRes.Error)
	}
	if publishRes := s.events.Publish(order.PullEvents()); !publishRes.Ok {
		return infrastructureFailure(*publishRes.Error)
	}
	return toDto(order)
}

// @implements REQ-ORD-002
func (s *OrderApplicationService) ConfirmOrder(rawOrderId string) shared.Result[orderdto.OrderSummaryDto, shared.OrderError] {
	idRes := sharedvo.NewOrderId(rawOrderId)
	if !idRes.Ok {
		return domainFailure(*idRes.Error)
	}
	foundRes := s.orders.FindById(idRes.Value)
	if !foundRes.Ok {
		return infrastructureFailure(*foundRes.Error)
	}
	confirmedRes := foundRes.Value.Confirm()
	if !confirmedRes.Ok {
		return domainFailure(*confirmedRes.Error)
	}
	confirmed := confirmedRes.Value
	// Confirm guarantees at least one line, so TotalAmount is always Ok.
	totalRes := confirmed.TotalAmount()
	items := toReserveItems(confirmed.Lines())
	if stockRes := s.inventory.ReserveStock(confirmed.ID(), items); !stockRes.Ok {
		return infrastructureFailure(*stockRes.Error)
	}
	if payRes := s.payment.Charge(confirmed.ID(), totalRes.Value); !payRes.Ok {
		if releaseRes := s.inventory.ReleaseStock(confirmed.ID(), items); !releaseRes.Ok {
			return infrastructureFailure(*releaseRes.Error)
		}
		return infrastructureFailure(*payRes.Error)
	}
	if saveRes := s.orders.Save(confirmed); !saveRes.Ok {
		if refundRes := s.payment.Refund(confirmed.ID(), totalRes.Value); !refundRes.Ok {
			return infrastructureFailure(*refundRes.Error)
		}
		return infrastructureFailure(*saveRes.Error)
	}
	if publishRes := s.events.Publish(confirmed.PullEvents()); !publishRes.Ok {
		return infrastructureFailure(*publishRes.Error)
	}
	return toDto(confirmed)
}

// @implements REQ-ORD-003
func (s *OrderApplicationService) CancelOrder(rawOrderId string) shared.Result[orderdto.OrderSummaryDto, shared.OrderError] {
	idRes := sharedvo.NewOrderId(rawOrderId)
	if !idRes.Ok {
		return domainFailure(*idRes.Error)
	}
	foundRes := s.orders.FindById(idRes.Value)
	if !foundRes.Ok {
		return infrastructureFailure(*foundRes.Error)
	}
	found := foundRes.Value
	cancelledRes := found.Cancel()
	if !cancelledRes.Ok {
		return domainFailure(*cancelledRes.Error)
	}
	cancelled := cancelledRes.Value
	if found.Status() == domainorder.StatusConfirmed {
		totalRes := found.TotalAmount()
		if !totalRes.Ok {
			return domainFailure(*totalRes.Error)
		}
		items := toReserveItems(found.Lines())
		if releaseRes := s.inventory.ReleaseStock(found.ID(), items); !releaseRes.Ok {
			return infrastructureFailure(*releaseRes.Error)
		}
		if refundRes := s.payment.Refund(found.ID(), totalRes.Value); !refundRes.Ok {
			return infrastructureFailure(*refundRes.Error)
		}
	}
	if saveRes := s.orders.Save(cancelled); !saveRes.Ok {
		return infrastructureFailure(*saveRes.Error)
	}
	if publishRes := s.events.Publish(cancelled.PullEvents()); !publishRes.Ok {
		return infrastructureFailure(*publishRes.Error)
	}
	return toDto(cancelled)
}

// @implements REQ-ORD-004
func (s *OrderApplicationService) GetOrder(rawOrderId string) shared.Result[orderdto.OrderSummaryDto, shared.OrderError] {
	idRes := sharedvo.NewOrderId(rawOrderId)
	if !idRes.Ok {
		return domainFailure(*idRes.Error)
	}
	foundRes := s.orders.FindById(idRes.Value)
	if !foundRes.Ok {
		return infrastructureFailure(*foundRes.Error)
	}
	return toDto(foundRes.Value)
}

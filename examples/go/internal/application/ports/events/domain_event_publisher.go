package eventsport

import (
	domainorder "example.com/ordering-go/internal/domain/entities/order"
	"example.com/ordering-go/internal/domain/shared"
)

// DomainEventPublisher publishes pulled domain events after a successful save.
type DomainEventPublisher interface {
	Publish(events []domainorder.DomainEvent) shared.Result[struct{}, shared.InfrastructureError]
}

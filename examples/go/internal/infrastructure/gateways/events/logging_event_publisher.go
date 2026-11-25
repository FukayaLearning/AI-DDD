package eventsgw

import (
	"fmt"
	"io"
	"os"

	eventsport "example.com/ordering-go/internal/application/ports/events"
	domainorder "example.com/ordering-go/internal/domain/entities/order"
	"example.com/ordering-go/internal/domain/shared"
)

// LoggingEventPublisher is the reference Infrastructure implementation of the
// DomainEventPublisher port. It writes each pulled event to its configured writer.
type LoggingEventPublisher struct {
	Out io.Writer
}

var _ eventsport.DomainEventPublisher = (*LoggingEventPublisher)(nil)

func NewLoggingEventPublisher() *LoggingEventPublisher {
	return &LoggingEventPublisher{Out: os.Stdout}
}

func (p *LoggingEventPublisher) Publish(events []domainorder.DomainEvent) shared.Result[struct{}, shared.InfrastructureError] {
	for _, event := range events {
		fmt.Fprintf(p.Out, "DOMAIN_EVENT %s %s\n", event.Type, event.OrderID)
	}
	return shared.Success[struct{}, shared.InfrastructureError](struct{}{})
}

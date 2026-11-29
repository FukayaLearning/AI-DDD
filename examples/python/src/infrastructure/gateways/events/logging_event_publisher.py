import json
from dataclasses import asdict
from src.application.ports.events.domain_event_publisher import DomainEventPublisher
from src.domain.entities.order.order import DomainEvent
from src.domain.shared.errors import InfrastructureError
from src.domain.shared.result import Ok, Result


class LoggingEventPublisher:
    """Reference infrastructure adapter: writes pulled events to standard output."""

    def publish(self, events: tuple[DomainEvent, ...]) -> Result[None, InfrastructureError]:
        for event in events:
            print(f"DOMAIN_EVENT {json.dumps(asdict(event), ensure_ascii=False)}", flush=True)
        return Ok(None)

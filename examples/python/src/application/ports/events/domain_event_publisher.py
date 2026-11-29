from typing import Protocol
from src.domain.entities.order.order import DomainEvent
from src.domain.shared.errors import InfrastructureError
from src.domain.shared.result import Result


class DomainEventPublisher(Protocol):
    def publish(self, events: tuple[DomainEvent, ...]) -> Result[None, InfrastructureError]: ...

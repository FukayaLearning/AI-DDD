package shared

// DomainError represents a violation of a domain invariant.
// It must never carry infrastructure-only concerns such as persistence failures.
type DomainError struct {
	Code    string
	Message string
}

// InfrastructureError represents a persistence or external-service failure.
type InfrastructureError struct {
	Code    string
	Message string
}

// ErrorKind discriminates the two failure families exposed by application use cases.
type ErrorKind string

const (
	ErrorKindDomain         ErrorKind = "domain"
	ErrorKindInfrastructure ErrorKind = "infrastructure"
)

// OrderError is the discriminated union returned by application use cases.
type OrderError struct {
	Kind    ErrorKind
	Code    string
	Message string
}

func NewDomainError(code, message string) DomainError {
	return DomainError{Code: code, Message: message}
}

func NewInfrastructureError(code, message string) InfrastructureError {
	return InfrastructureError{Code: code, Message: message}
}

func NewOrderErrorFromDomain(err DomainError) OrderError {
	return OrderError{Kind: ErrorKindDomain, Code: err.Code, Message: err.Message}
}

func NewOrderErrorFromInfrastructure(err InfrastructureError) OrderError {
	return OrderError{Kind: ErrorKindInfrastructure, Code: err.Code, Message: err.Message}
}

func (e OrderError) IsDomain() bool {
	return e.Kind == ErrorKindDomain
}

func (e OrderError) IsInfrastructure() bool {
	return e.Kind == ErrorKindInfrastructure
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DomainError {
    pub code: String,
    pub message: String,
}

impl DomainError {
    pub fn new(code: &str, message: &str) -> Self {
        Self {
            code: code.to_string(),
            message: message.to_string(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct InfrastructureError {
    pub code: String,
    pub message: String,
}

impl InfrastructureError {
    pub fn new(code: &str, message: &str) -> Self {
        Self {
            code: code.to_string(),
            message: message.to_string(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum OrderError {
    Domain(DomainError),
    Infrastructure(InfrastructureError),
}

impl OrderError {
    pub fn code(&self) -> &str {
        match self {
            OrderError::Domain(error) => &error.code,
            OrderError::Infrastructure(error) => &error.code,
        }
    }

    pub fn message(&self) -> &str {
        match self {
            OrderError::Domain(error) => &error.message,
            OrderError::Infrastructure(error) => &error.message,
        }
    }
}

impl From<DomainError> for OrderError {
    fn from(error: DomainError) -> Self {
        OrderError::Domain(error)
    }
}

impl From<InfrastructureError> for OrderError {
    fn from(error: InfrastructureError) -> Self {
        OrderError::Infrastructure(error)
    }
}

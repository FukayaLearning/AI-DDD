use crate::domain::shared::errors::DomainError;
use crate::domain::shared::result::DomainResult;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Currency {
    JPY,
    USD,
}

impl Currency {
    pub fn as_str(&self) -> &'static str {
        match self {
            Currency::JPY => "JPY",
            Currency::USD => "USD",
        }
    }

    pub fn from_str(raw: &str) -> DomainResult<Currency, DomainError> {
        match raw {
            "JPY" => DomainResult::Ok(Currency::JPY),
            "USD" => DomainResult::Ok(Currency::USD),
            _ => DomainResult::Err(DomainError::new(
                "CURRENCY_MISMATCH",
                "Unsupported currency",
            )),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Money {
    amount: i64,
    currency: Currency,
}

impl Money {
    pub fn new(amount: i64, currency: Currency) -> DomainResult<Money, DomainError> {
        if amount < 0 {
            return DomainResult::Err(DomainError::new(
                "INVALID_MONEY_AMOUNT",
                "Money amount must be non-negative",
            ));
        }
        DomainResult::Ok(Money { amount, currency })
    }

    pub fn zero(currency: Currency) -> Money {
        Money {
            amount: 0,
            currency,
        }
    }

    pub fn amount(&self) -> i64 {
        self.amount
    }

    pub fn currency(&self) -> Currency {
        self.currency
    }

    pub fn add(&self, other: &Money) -> DomainResult<Money, DomainError> {
        if self.currency != other.currency {
            return DomainResult::Err(DomainError::new(
                "CURRENCY_MISMATCH",
                "Cannot add Money with different currencies",
            ));
        }
        match self.amount.checked_add(other.amount) {
            Some(sum) => DomainResult::Ok(Money {
                amount: sum,
                currency: self.currency,
            }),
            None => DomainResult::Err(DomainError::new(
                "INVALID_MONEY_AMOUNT",
                "Money addition overflow",
            )),
        }
    }

    pub fn multiply(&self, quantity: u32) -> DomainResult<Money, DomainError> {
        match self.amount.checked_mul(quantity as i64) {
            Some(product) => DomainResult::Ok(Money {
                amount: product,
                currency: self.currency,
            }),
            None => DomainResult::Err(DomainError::new(
                "INVALID_MONEY_AMOUNT",
                "Money multiplication overflow",
            )),
        }
    }
}

pub fn create_money(amount: i64, currency: Currency) -> DomainResult<Money, DomainError> {
    Money::new(amount, currency)
}

pub fn add_money(left: &Money, right: &Money) -> DomainResult<Money, DomainError> {
    left.add(right)
}

pub fn multiply_money(money: &Money, quantity: u32) -> DomainResult<Money, DomainError> {
    money.multiply(quantity)
}

from datetime import date
from typing import List

import strawberry

from models.types import Decimal

# Unidad III, Actividad 4: series diarias para las gráficas. Son resultados calculados, no tablas.


@strawberry.type
class FinancialPoint:
    date: date
    total_income: Decimal
    total_expense: Decimal
    net: Decimal
    balance: Decimal


@strawberry.type
class AccountFinancialSeries:
    account_id: strawberry.ID
    account_name: str
    currency: str
    from_date: date
    to_date: date
    opening_balance: Decimal
    closing_balance: Decimal
    points: List[FinancialPoint]


@strawberry.type
class CompanyFinancialSeries:
    company_id: strawberry.ID
    currency: str
    from_date: date
    to_date: date
    opening_balance: Decimal
    closing_balance: Decimal
    points: List[FinancialPoint]


def _points(data):
    return [FinancialPoint(**p) for p in data["points"]]


def account_series_from_dict(data):
    return AccountFinancialSeries(**{**data, "points": _points(data)})


def company_series_from_dict(data):
    return CompanyFinancialSeries(**{**data, "points": _points(data)})

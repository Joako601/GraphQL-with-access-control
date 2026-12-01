"""Unidad III, Actividad 4: series diarias para las gráficas.

accountBalance y generalBalance siguen siendo la referencia: la serie toma de ellos el saldo inicial y el saldo
final, y solo reparte el período en días. Así el último punto no puede contar una historia distinta.
"""
from datetime import timedelta
from decimal import Decimal

from repositories import series_repository as repo
from services import balance_service
from services.validators import AppError, parse_id

CENTAVO = Decimal("0.01")
CERO = Decimal("0.00")
# Un año es suficiente para cualquier gráfica diaria legible y acota el tamaño de la respuesta.
MAXIMO_DIAS = 366


def validar_periodo(from_date, to_date):
    """Mismas reglas que los balances (fromDate <= toDate) y, además, un máximo de días por serie."""
    balance_service.limites_del_periodo(from_date, to_date)
    dias = (to_date - from_date).days + 1
    if dias > MAXIMO_DIAS:
        raise AppError(f"El período de una gráfica admite como máximo {MAXIMO_DIAS} días (se pidieron {dias})")
    return dias


def construir_puntos(from_date, to_date, opening, filas):
    """Un punto por día, en orden ascendente. Un día sin movimientos vale 0.00 y conserva el saldo.

    balance(día) = opening + ingresos acumulados hasta ese día − egresos acumulados hasta ese día
    """
    por_dia = {fila["dia"]: fila for fila in filas}
    fuera = [dia for dia in por_dia if not from_date <= dia <= to_date]
    if fuera:
        raise AppError("La serie recibió días fuera del período")

    puntos = []
    saldo = Decimal(opening).quantize(CENTAVO)
    dia = from_date
    while dia <= to_date:
        fila = por_dia.get(dia)
        income = Decimal(fila["total_income"]).quantize(CENTAVO) if fila else CERO
        expense = Decimal(fila["total_expense"]).quantize(CENTAVO) if fila else CERO
        net = income - expense
        saldo += net
        puntos.append({"date": dia, "total_income": income, "total_expense": expense, "net": net,
                       "balance": saldo})
        dia += timedelta(days=1)
    return puntos


def _serie(leer_balance, company_id, from_date, to_date, account_id=None):
    """Lee el balance de referencia y los totales diarios; el último saldo debe coincidir con closingBalance.

    Son dos consultas: si entre ambas se registró un movimiento, los números no cuadran y se repite una vez.
    """
    inicio, fin = balance_service.limites_del_periodo(from_date, to_date)
    for _ in range(2):
        balance = leer_balance()
        filas = repo.obtener_totales_diarios(company_id, inicio, fin, account_id)
        puntos = construir_puntos(from_date, to_date, balance["opening_balance"], filas)
        if puntos[-1]["balance"] == balance["closing_balance"]:
            return balance, puntos
    raise AppError("La serie no coincide con el balance del período; vuelve a consultar")


def serie_de_cuenta(account_id, from_date, to_date, actor):
    validar_periodo(from_date, to_date)
    # balance_de_cuenta exige accounts.read y transactions.read, toma la empresa del token y responde
    # "Cuenta no disponible" para una cuenta ajena o inexistente: no revela nombre ni importes.
    # Dentro de _serie, leer_balance va antes de agrupar movimientos: sin permiso o con una cuenta ajena no se
    # llega a consultar la tabla de movimientos.
    cuenta_id = parse_id(account_id, "ID de cuenta")

    def leer_balance():
        return balance_service.balance_de_cuenta(account_id, from_date, to_date, actor)

    cuenta, puntos = _serie(leer_balance, actor["company_id"], from_date, to_date, cuenta_id)
    return {
        "account_id": cuenta["account_id"],
        "account_name": cuenta["account_name"],
        "currency": balance_service.MONEDA,
        "from_date": from_date,
        "to_date": to_date,
        "opening_balance": cuenta["opening_balance"],
        "closing_balance": cuenta["closing_balance"],
        "points": puntos,
    }


def serie_de_empresa(from_date, to_date, actor):
    validar_periodo(from_date, to_date)

    def leer_balance():
        return balance_service.balance_general(from_date, to_date, actor)

    general, puntos = _serie(leer_balance, actor["company_id"], from_date, to_date)
    return {
        "company_id": general["company_id"],
        "currency": general["currency"],
        "from_date": from_date,
        "to_date": to_date,
        "opening_balance": general["opening_balance"],
        "closing_balance": general["closing_balance"],
        "points": puntos,
    }

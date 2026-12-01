"""Unidad III, Actividad 4: reglas de la serie diaria, sin base de datos.

Automatiza G01, G04, G06 y G09 con los datos de control (tabla del PDF, escrita a mano aquí). Las filas simulan lo
que devuelven obtener_balances y obtener_totales_diarios para el período del 26 al 30 de octubre de 2026.
    python -m unittest pruebas.test_unidad3_actividad4_series -v
"""
import unittest
from datetime import date
from decimal import Decimal
from unittest.mock import patch

from services import balance_service, series_service
from services.validators import AppError

ACTOR = {"id": 1, "company_id": 7, "user_id": 1}
DESDE, HASTA = date(2026, 10, 26), date(2026, 10, 30)


def balance(account_id, name, opening="0", income="0", expense="0"):
    return {"account_id": account_id, "account_name": name, "is_active": True, "opening_balance": Decimal(opening),
            "total_income": Decimal(income), "total_expense": Decimal(expense)}


def dia(d, income="0", expense="0"):
    return {"dia": date(2026, 10, d), "total_income": Decimal(income), "total_expense": Decimal(expense)}


BALANCES = {1: balance(1, "Banco", "1000.00", "3000.00", "2200.00"),
            2: balance(2, "Caja", "0", "500.00", "700.00"),
            3: balance(3, "Ahorro")}
DIAS = {1: [dia(26, income="3000.00"), dia(27, expense="1200.00"), dia(28, expense="1000.00")],
        2: [dia(26, income="500.00"), dia(29, expense="700.00")],
        3: [],
        None: [dia(26, income="3500.00"), dia(27, expense="1200.00"), dia(28, expense="1000.00"),
               dia(29, expense="700.00")]}


def obtener_balances(company_id, inicio, fin, account_id=None):
    # La empresa 7 es la del token; cualquier otra cuenta (p. ej. 99, de otra empresa) no aparece.
    if account_id is None:
        return list(BALANCES.values())
    return [BALANCES[account_id]] if account_id in BALANCES else []


def obtener_totales_diarios(company_id, inicio, fin, account_id=None):
    return DIAS[account_id]


def texto(puntos, campo):
    return [f"{p[campo]:.2f}" for p in puntos]


class SerieTest(unittest.TestCase):
    def setUp(self):
        for objetivo, nombre, reemplazo in (
            (balance_service.repo, "obtener_balances", obtener_balances),
            (series_service.repo, "obtener_totales_diarios", obtener_totales_diarios),
            (balance_service, "exigir_permiso", lambda *a, **k: ACTOR),
        ):
            parche = patch.object(objetivo, nombre, side_effect=reemplazo)
            self.addCleanup(parche.stop)
            setattr(self, nombre, parche.start())

    def cuenta(self, account_id):
        return series_service.serie_de_cuenta(str(account_id), DESDE, HASTA, ACTOR)

    def test_G01_banco_termina_en_1800(self):
        serie = self.cuenta(1)
        self.assertEqual(texto(serie["points"], "balance"), ["4000.00", "2800.00", "1800.00", "1800.00", "1800.00"])
        self.assertEqual(serie["points"][-1]["balance"], serie["closing_balance"])
        self.assertEqual(f"{serie['closing_balance']:.2f}", "1800.00")
        self.assertEqual(serie["account_name"], "Banco")

    def test_G02_caja_termina_en_rojo(self):
        serie = self.cuenta(2)
        self.assertEqual(texto(serie["points"], "balance"), ["500.00", "500.00", "500.00", "-200.00", "-200.00"])

    def test_G03_ahorro_sin_movimientos_cinco_dias_en_cero(self):
        serie = self.cuenta(3)
        self.assertEqual([p["date"] for p in serie["points"]], [date(2026, 10, d) for d in range(26, 31)])
        for campo in ("total_income", "total_expense", "net", "balance"):
            self.assertEqual(set(texto(serie["points"], campo)), {"0.00"})

    def test_G04_empresa_tabla_del_pdf(self):
        serie = series_service.serie_de_empresa(DESDE, HASTA, ACTOR)
        self.assertEqual(f"{serie['opening_balance']:.2f}", "1000.00")
        self.assertEqual(texto(serie["points"], "total_income"), ["3500.00", "0.00", "0.00", "0.00", "0.00"])
        self.assertEqual(texto(serie["points"], "total_expense"), ["0.00", "1200.00", "1000.00", "700.00", "0.00"])
        self.assertEqual(texto(serie["points"], "net"), ["3500.00", "-1200.00", "-1000.00", "-700.00", "0.00"])
        self.assertEqual(texto(serie["points"], "balance"), ["4500.00", "3300.00", "2300.00", "1600.00", "1600.00"])
        self.assertEqual(f"{serie['closing_balance']:.2f}", "1600.00")
        self.assertEqual((serie["currency"], serie["company_id"]), ("MXN", 7))

    def test_G06_suma_de_cierres_por_cuenta_igual_al_cierre_general(self):
        general = balance_service.balance_general(DESDE, HASTA, ACTOR)
        suma = sum((c["closing_balance"] for c in general["accounts"]), Decimal("0.00"))
        self.assertEqual(suma, general["closing_balance"])
        ultimos = sum((self.cuenta(c)["points"][-1]["balance"] for c in BALANCES), Decimal("0.00"))
        self.assertEqual(ultimos, series_service.serie_de_empresa(DESDE, HASTA, ACTOR)["points"][-1]["balance"])

    def test_G09_cuenta_ajena_se_rechaza_sin_revelar_datos(self):
        with self.assertRaisesRegex(AppError, "^Cuenta no disponible$"):
            self.cuenta(99)
        # No se llegó a agrupar movimientos de la cuenta ajena.
        self.obtener_totales_diarios.assert_not_called()

    def test_permisos_exigidos_y_empresa_del_token(self):
        series_service.serie_de_empresa(DESDE, HASTA, ACTOR)
        codigos = {c.args[1] for c in self.exigir_permiso.call_args_list}
        self.assertEqual(codigos, {"accounts.read", "transactions.read"})
        self.assertEqual(self.obtener_totales_diarios.call_args.args[0], 7)

    def test_sin_permiso_no_hay_serie(self):
        self.exigir_permiso.side_effect = AppError("Permiso denegado: el rol X no tiene el permiso accounts.read")
        with self.assertRaisesRegex(AppError, "^Permiso denegado"):
            series_service.serie_de_empresa(DESDE, HASTA, ACTOR)
        self.obtener_totales_diarios.assert_not_called()


class ReglasTest(unittest.TestCase):
    def test_un_punto_por_dia_en_orden_y_decimal(self):
        puntos = series_service.construir_puntos(date(2026, 11, 1), date(2026, 11, 3), Decimal("0"),
                                                 [{"dia": date(2026, 11, 2), "total_income": Decimal("0.10"),
                                                   "total_expense": Decimal("0.20")}])
        self.assertEqual([p["date"].day for p in puntos], [1, 2, 3])
        # Con float, 0.1 - 0.2 daría -0.1000000000000000055...; con Decimal es exacto.
        self.assertEqual(texto(puntos, "balance"), ["0.00", "-0.10", "-0.10"])
        self.assertTrue(all(isinstance(p["balance"], Decimal) for p in puntos))

    def test_un_solo_dia(self):
        puntos = series_service.construir_puntos(DESDE, DESDE, Decimal("5.00"), [])
        self.assertEqual(texto(puntos, "balance"), ["5.00"])

    def test_periodo_invertido_o_demasiado_largo(self):
        with self.assertRaisesRegex(AppError, "fromDate no puede"):
            series_service.validar_periodo(HASTA, DESDE)
        with self.assertRaisesRegex(AppError, "como máximo 366 días"):
            series_service.validar_periodo(date(2025, 1, 1), date(2026, 1, 2))
        self.assertEqual(series_service.validar_periodo(date(2026, 1, 1), date(2026, 12, 31)), 365)

    def test_dia_fuera_del_periodo_se_rechaza(self):
        with self.assertRaises(AppError):
            series_service.construir_puntos(DESDE, HASTA, Decimal("0"), [dia(25, income="1.00")])

    def test_si_la_serie_no_cuadra_con_el_balance_se_reintenta_y_luego_falla(self):
        lecturas = iter([{"opening_balance": Decimal("0.00"), "closing_balance": Decimal("9.00")}] * 2)
        with patch.object(series_service.repo, "obtener_totales_diarios", return_value=[]) as totales:
            with self.assertRaisesRegex(AppError, "no coincide"):
                series_service._serie(lambda: next(lecturas), 7, DESDE, HASTA)
        self.assertEqual(totales.call_count, 2)


if __name__ == "__main__":
    unittest.main()

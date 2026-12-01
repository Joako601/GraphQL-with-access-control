r"""Unidad III, Actividad 4: comprobaciones G01 a G10 contra el API real.

Requiere la API de docker compose y el conjunto de unidad3_actividad4_datos.py ya cargado. Desde la raíz:
    python pruebas/unidad3_actividad4_evidencias.py
Guarda docs/Unidad3Actividad4/evidencias/resultados.json (sin tokens). G10 registra un movimiento y al final lo
anula con deleteTransaction, así que el conjunto queda como estaba.
"""
import json
import sys
import uuid
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import unidad3_actividad4_datos as d  # noqa: E402

SALIDA = d.ROOT / "docs" / "Unidad3Actividad4" / "evidencias" / "resultados.json"
CONTROL = {"f": "2026-10-26", "t": "2026-10-30"}
NOVIEMBRE = {"f": "2026-11-01", "t": "2026-11-30"}

CUENTA = """query SerieDeCuenta($a: ID!, $f: Date!, $t: Date!) {
  accountFinancialSeries(accountId: $a, fromDate: $f, toDate: $t) {
    accountId accountName currency fromDate toDate openingBalance closingBalance
    points { date totalIncome totalExpense net balance }
  }
  accountBalance(accountId: $a, fromDate: $f, toDate: $t) { closingBalance isInRed }
}"""
EMPRESA = """query SerieDeEmpresa($f: Date!, $t: Date!) {
  companyFinancialSeries(fromDate: $f, toDate: $t) {
    companyId currency fromDate toDate openingBalance closingBalance
    points { date totalIncome totalExpense net balance }
  }
  generalBalance(fromDate: $f, toDate: $t) {
    openingBalance totalIncome totalExpense profit closingBalance isInRed accountsInRed
    accounts { accountId accountName openingBalance closingBalance isInRed }
  }
}"""

resultados = []


def caso(codigo, descripcion, esperado, obtenido, aprobado):
    resultados.append({"caso": codigo, "comprobacion": descripcion, "esperado": esperado, "obtenido": obtenido,
                       "resultado": "OK" if aprobado else "FALLA"})
    print(f"[{'OK' if aprobado else 'FALLA'}] {codigo} {descripcion}: esperado {esperado!r}, obtenido {obtenido!r}")


def error(respuesta):
    return (respuesta.get("errors") or [{}])[0].get("message")


def main():
    valeria, pedro = d.token_de("Valeria"), d.token_de("Pedro")
    if not valeria:
        raise SystemExit("Primero carga el conjunto: python pruebas/unidad3_actividad4_datos.py")
    cuentas = d.ids_de_cuentas(valeria)
    company = d.ok(d.gql("{ me { companyId } }", token=valeria), "me")["companyId"]
    conceptos = {c["name"]: c["id"] for c in d.ok(
        d.gql("query($c: ID!) { concepts(companyId: $c) { id name } }", {"c": company}, valeria), "concepts")}

    def serie_cuenta(nombre, periodo=CONTROL, token=valeria):
        return d.gql(CUENTA, {"a": cuentas[nombre], **periodo}, token)

    # G01 y G02: la línea termina donde termina accountBalance.
    for codigo, nombre, cierre, rojo in (("G01", "Banco", "1800.00", False), ("G02", "Caja", "-200.00", True)):
        data = serie_cuenta(nombre)["data"]
        serie, bal = data["accountFinancialSeries"], data["accountBalance"]
        ultimo = serie["points"][-1]["balance"]
        caso(codigo, f"{nombre} del 26 al 30", {"ultimo": cierre, "isInRed": rojo},
             {"ultimo": ultimo, "accountBalance.closingBalance": bal["closingBalance"], "isInRed": bal["isInRed"]},
             ultimo == cierre == bal["closingBalance"] and bal["isInRed"] is rojo)

    # G03: Ahorro sin movimientos: cinco días en cero y saldo 0.00.
    serie = serie_cuenta("Ahorro")["data"]["accountFinancialSeries"]
    ceros = all(p[k] == "0.00" for p in serie["points"] for k in ("totalIncome", "totalExpense", "net", "balance"))
    caso("G03", "Ahorro sin movimientos", {"dias": 5, "todoEnCero": True, "closing": "0.00"},
         {"dias": len(serie["points"]), "todoEnCero": ceros, "closing": serie["closingBalance"]},
         len(serie["points"]) == 5 and ceros and serie["closingBalance"] == "0.00")

    # G04: la línea global reproduce la tabla del PDF y termina en 1,600.00.
    data = d.gql(EMPRESA, CONTROL, valeria)["data"]
    saldos = [p["balance"] for p in data["companyFinancialSeries"]["points"]]
    esperado = ["4500.00", "3300.00", "2300.00", "1600.00", "1600.00"]
    caso("G04", "Empresa completa del 26 al 30", {"saldos": esperado, "generalBalance.closingBalance": "1600.00"},
         {"saldos": saldos, "generalBalance.closingBalance": data["generalBalance"]["closingBalance"]},
         saldos == esperado and data["generalBalance"]["closingBalance"] == "1600.00")

    # G05: otro período cambia fechas, número de puntos, indicadores y cierre.
    nov = d.gql(EMPRESA, NOVIEMBRE, valeria)["data"]
    resumen = lambda x: {"fromDate": x["companyFinancialSeries"]["fromDate"],  # noqa: E731
                         "puntos": len(x["companyFinancialSeries"]["points"]),
                         "totalIncome": x["generalBalance"]["totalIncome"],
                         "closing": x["companyFinancialSeries"]["closingBalance"]}
    caso("G05", "Cambiar el período (26-30 oct -> 1-30 nov)",
         {"oct": {"fromDate": "2026-10-26", "puntos": 5, "totalIncome": "3500.00", "closing": "1600.00"},
          "nov": {"fromDate": "2026-11-01", "puntos": 30, "totalIncome": "88450.45", "closing": "22305.80"}},
         {"oct": resumen(data), "nov": resumen(nov)},
         resumen(data) == {"fromDate": "2026-10-26", "puntos": 5, "totalIncome": "3500.00", "closing": "1600.00"}
         and resumen(nov) == {"fromDate": "2026-11-01", "puntos": 30, "totalIncome": "88450.45",
                              "closing": "22305.80"})

    # G06: suma de cierres por cuenta = cierre general, en ambos períodos.
    obtenido = {}
    for etiqueta, x in (("oct", data), ("nov", nov)):
        suma = sum((Decimal(c["closingBalance"]) for c in x["generalBalance"]["accounts"]), Decimal("0.00"))
        obtenido[etiqueta] = {"sumaCuentas": f"{suma:.2f}", "general": x["generalBalance"]["closingBalance"],
                              "ultimoPunto": x["companyFinancialSeries"]["points"][-1]["balance"]}
    caso("G06", "Comparar cuentas", {"oct": "1600.00", "nov": "22305.80"}, obtenido,
         all(len(set(v.values())) == 1 for v in obtenido.values())
         and obtenido["oct"]["general"] == "1600.00" and obtenido["nov"]["general"] == "22305.80")

    # G07: CONSULTA lee las gráficas y no registra movimientos.
    lectura = d.gql(EMPRESA, NOVIEMBRE, pedro)
    escritura = d.gql(d.CREATE_TX, {"k": str(uuid.uuid4()), "a": cuentas["Banco"], "c": conceptos["Cobro de servicios"], "t": "INCOME",
                                    "m": "10.00", "d": "2026-11-30T12:00:00Z"}, pedro)
    caso("G07", "Rol Consulta", {"lectura": "22305.80", "escritura": "Permiso denegado ... transactions.write"},
         {"lectura": (lectura.get("data") or {}).get("companyFinancialSeries", {}).get("closingBalance"),
          "escritura": error(escritura)},
         not lectura.get("errors") and lectura["data"]["companyFinancialSeries"]["closingBalance"] == "22305.80"
         and (error(escritura) or "").startswith("Permiso denegado") and escritura.get("data") is None)

    # G08: sin token o con un token alterado no hay datos financieros.
    sin = d.gql(EMPRESA, NOVIEMBRE)
    alterado = d.gql(EMPRESA, NOVIEMBRE, valeria[:-4] + ("AAAA" if not valeria.endswith("AAAA") else "BBBB"))
    caso("G08", "Sin token o token inválido", {"data": None},
         {"sinToken": error(sin), "tokenAlterado": error(alterado), "data": [sin.get("data"), alterado.get("data")]},
         sin.get("data") is None and alterado.get("data") is None and error(sin) and error(alterado))

    # G09: una cuenta de otra empresa se rechaza con el mismo mensaje que una inexistente.
    beto = d.login(d.ADMIN_AJENA[1])
    ajena = d.ids_de_cuentas(beto)["Cuenta ajena"]
    r_ajena = d.gql(CUENTA, {"a": ajena, **NOVIEMBRE}, valeria)
    r_inexistente = d.gql(CUENTA, {"a": "999999", **NOVIEMBRE}, valeria)
    texto = json.dumps(r_ajena, ensure_ascii=False)
    caso("G09", "Cuenta de otra empresa", {"mensaje": "Cuenta no disponible", "revela": False},
         {"mensaje": error(r_ajena), "inexistente": error(r_inexistente), "data": r_ajena.get("data"),
          "revela": "Cuenta ajena" in texto or "7777" in texto},
         error(r_ajena) == error(r_inexistente) == "Cuenta no disponible" and r_ajena.get("data") is None
         and "Cuenta ajena" not in texto and "7777" not in texto)

    # G10: un movimiento nuevo cambia la barra del día y el saldo; después se anula.
    antes = serie_cuenta("Banco", NOVIEMBRE)["data"]["accountFinancialSeries"]
    nuevo = d.ok(d.gql(d.CREATE_TX, {"k": str(uuid.uuid4()), "a": cuentas["Banco"],
                                     "c": conceptos["Cobro de servicios"], "t": "INCOME", "m": "1234.56",
                                     "d": "2026-11-30T12:00:00Z", "s": "G10 movimiento de prueba"}, valeria),
                 "createTransaction")["id"]
    despues = serie_cuenta("Banco", NOVIEMBRE)["data"]["accountFinancialSeries"]
    d.ok(d.gql("mutation($id: ID!) { deleteTransaction(id: $id) { id } }", {"id": nuevo}, valeria),
         "deleteTransaction")
    restaurado = serie_cuenta("Banco", NOVIEMBRE)["data"]["accountFinancialSeries"]
    obtenido = {"ingreso30": [antes["points"][-1]["totalIncome"], despues["points"][-1]["totalIncome"]],
                "saldoFinal": [antes["closingBalance"], despues["closingBalance"]],
                "trasAnular": restaurado["closingBalance"]}
    caso("G10", "Nuevo movimiento válido (Banco, 30 nov, +1,234.56)",
         {"ingreso30": ["0.00", "1234.56"], "saldoFinal": ["16980.10", "18214.66"], "trasAnular": "16980.10"},
         obtenido, obtenido == {"ingreso30": ["0.00", "1234.56"], "saldoFinal": ["16980.10", "18214.66"],
                                "trasAnular": "16980.10"})

    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text(json.dumps(resultados, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    fallas = [r["caso"] for r in resultados if r["resultado"] != "OK"]
    print(f"\n{len(resultados) - len(fallas)}/{len(resultados)} casos OK" + (f"; fallan {fallas}" if fallas else ""))
    return not fallas


if __name__ == "__main__":
    raise SystemExit(0 if main() else 1)

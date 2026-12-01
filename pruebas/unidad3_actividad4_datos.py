r"""Unidad III, Actividad 4: conjunto de datos reproducible para las gráficas.

No usa valores aleatorios: cada movimiento está escrito abajo, así cualquier equipo reconstruye exactamente los
mismos datos y los mismos resultados. Todo pasa por el API GraphQL (login, permisos, idempotencia), no por SQL.
Requiere la API de docker compose. Desde la raíz del proyecto:

    python pruebas/unidad3_actividad4_datos.py              # cargar (idempotente) y verificar
    python pruebas/unidad3_actividad4_datos.py --restaurar  # anula movimientos agregados a mano (p. ej. G10)
    python pruebas/unidad3_actividad4_datos.py --verificar  # solo compara el API con los esperados
    python pruebas/unidad3_actividad4_datos.py --resumen    # imprime las tablas de docs/.../datos_demo.md

Variable opcional: API_URL (por defecto http://127.0.0.1:8004/graphql).
"""
import json
import os
import sys
import urllib.error
import urllib.request
import uuid
from collections import Counter
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
API = os.getenv("API_URL", "http://127.0.0.1:8004/graphql")
SALIDA = ROOT / "docs" / "Unidad3Actividad4" / "resultados_esperados.json"
PASSWORD = "secreto123"
HORA = "T12:00:00Z"  # todas las fechas a mediodía UTC: el día UTC coincide con el día local de México

EMPRESA = "Empresa Demo Gráficas"
EMPRESA_AJENA = "Empresa Ajena Gráficas"
USUARIOS = {  # nombre -> (correo, rol); el administrador se crea con createCompanyAdmin
    "Valeria": ("valeria.graficas@empresa.test", "ADMINISTRADOR"),
    "Pedro": ("pedro.graficas@empresa.test", "CONSULTA"),
}
ADMIN_AJENA = ("Beto Ajeno", "beto.ajena@empresa.test")

CUENTAS = [("Banco", "DEBIT"), ("Caja", "CASH"), ("Ahorro", "SAVINGS"), ("Tarjeta", "CREDIT")]
INGRESO, EGRESO = "INCOME", "EXPENSE"
CONCEPTOS = {
    "Venta de contado": INGRESO, "Cobro de servicios": INGRESO, "Intereses ganados": INGRESO,
    "Pago de renta": EGRESO, "Compra de insumos": EGRESO, "Pago de nómina": EGRESO,
}

# Datos de control: los mismos seis movimientos de la actividad de balances (Unidad II, Actividad 7).
# (cuenta, fecha, concepto, importe, descripción)
CONTROL = [
    ("Banco", "2026-10-25", "Cobro de servicios", "1000.00", "Ingreso de apertura"),
    ("Banco", "2026-10-26", "Cobro de servicios", "3000.00", "Cobro de servicios"),
    ("Banco", "2026-10-27", "Pago de renta", "1200.00", "Pago de renta"),
    ("Banco", "2026-10-28", "Compra de insumos", "1000.00", "Compra de materiales"),
    ("Caja", "2026-10-26", "Venta de contado", "500.00", "Venta de contado"),
    ("Caja", "2026-10-29", "Compra de insumos", "700.00", "Pago de insumos"),
]

# Datos de visualización: noviembre de 2026. Sin movimientos los días 1, 8, 15, 22 y 29 (domingos).
# Ahorro no tiene movimientos del 1 al 15; Tarjeta solo registra egresos y termina en rojo.
VISUALIZACION = [
    ("Banco", "2026-11-02", "Cobro de servicios", "12500.00", "Cobro de servicios cliente A"),
    ("Caja", "2026-11-02", "Venta de contado", "1850.50", "Ventas del día"),
    ("Banco", "2026-11-02", "Pago de renta", "8000.00", "Renta de noviembre"),
    ("Caja", "2026-11-03", "Venta de contado", "2340.00", "Ventas del día"),
    ("Tarjeta", "2026-11-03", "Compra de insumos", "3420.75", "Insumos de oficina"),
    ("Banco", "2026-11-04", "Compra de insumos", "1275.40", "Papelería y consumibles"),
    ("Caja", "2026-11-05", "Venta de contado", "980.00", "Ventas del día"),
    ("Caja", "2026-11-05", "Compra de insumos", "450.25", "Insumos de limpieza"),
    ("Banco", "2026-11-06", "Cobro de servicios", "6800.00", "Cobro de servicios cliente B"),
    ("Tarjeta", "2026-11-06", "Compra de insumos", "1890.00", "Licencias de software"),
    ("Caja", "2026-11-07", "Venta de contado", "3150.00", "Ventas de fin de semana"),
    ("Banco", "2026-11-09", "Pago de nómina", "9600.00", "Nómina primera quincena"),
    ("Tarjeta", "2026-11-09", "Compra de insumos", "760.30", "Refacciones"),
    ("Caja", "2026-11-10", "Venta de contado", "1420.00", "Ventas del día"),
    ("Banco", "2026-11-11", "Cobro de servicios", "4250.00", "Cobro de servicios cliente C"),
    ("Caja", "2026-11-11", "Compra de insumos", "615.80", "Insumos de cafetería"),
    ("Tarjeta", "2026-11-12", "Compra de insumos", "5230.00", "Equipo de cómputo"),
    ("Caja", "2026-11-13", "Venta de contado", "2780.00", "Ventas del día"),
    ("Banco", "2026-11-13", "Compra de insumos", "2150.00", "Materiales de instalación"),
    ("Caja", "2026-11-14", "Venta de contado", "1960.00", "Ventas de fin de semana"),
    ("Banco", "2026-11-16", "Cobro de servicios", "15000.00", "Proyecto cliente D"),
    ("Ahorro", "2026-11-16", "Cobro de servicios", "5000.00", "Anticipo depositado en ahorro"),
    ("Caja", "2026-11-17", "Venta de contado", "1230.00", "Ventas del día"),
    ("Tarjeta", "2026-11-17", "Compra de insumos", "2675.90", "Mobiliario"),
    ("Banco", "2026-11-18", "Compra de insumos", "3480.00", "Materiales de instalación"),
    ("Caja", "2026-11-18", "Compra de insumos", "320.00", "Insumos de limpieza"),
    ("Caja", "2026-11-19", "Venta de contado", "2560.00", "Ventas del día"),
    ("Ahorro", "2026-11-19", "Intereses ganados", "42.35", "Intereses semanales"),
    ("Banco", "2026-11-20", "Cobro de servicios", "7300.00", "Cobro de servicios cliente E"),
    ("Tarjeta", "2026-11-20", "Compra de insumos", "1145.60", "Herramientas"),
    ("Caja", "2026-11-21", "Venta de contado", "3890.00", "Ventas de fin de semana"),
    ("Banco", "2026-11-23", "Pago de nómina", "9600.00", "Nómina segunda quincena"),
    ("Banco", "2026-11-23", "Cobro de servicios", "2200.00", "Cobro de servicios cliente A"),
    ("Caja", "2026-11-24", "Venta de contado", "1675.00", "Ventas del día"),
    ("Tarjeta", "2026-11-24", "Compra de insumos", "980.45", "Consumibles de impresión"),
    ("Ahorro", "2026-11-25", "Compra de insumos", "1500.00", "Retiro para compra de insumos"),
    ("Banco", "2026-11-26", "Intereses ganados", "85.50", "Intereses de la cuenta"),
    ("Caja", "2026-11-26", "Compra de insumos", "540.00", "Insumos de cafetería"),
    ("Banco", "2026-11-27", "Cobro de servicios", "9150.00", "Cobro de servicios cliente F"),
    ("Tarjeta", "2026-11-27", "Compra de insumos", "4310.20", "Equipo de red"),
    ("Caja", "2026-11-28", "Venta de contado", "2240.00", "Ventas de fin de semana"),
    ("Banco", "2026-11-30", "Pago de renta", "8000.00", "Renta de diciembre (anticipada)"),
    ("Ahorro", "2026-11-30", "Intereses ganados", "47.10", "Intereses semanales"),
    ("Caja", "2026-11-30", "Pago de nómina", "1800.00", "Apoyo de nómina en efectivo"),
]

# Se registra y luego se elimina con deleteTransaction (is_active = FALSE): no debe aparecer en ninguna serie.
INACTIVO = ("Banco", "2026-11-10", "Pago de renta", "8000.00", "Renta duplicada (anulada)")

# Cuenta de otra empresa para G09.
AJENO = ("Cuenta ajena", "2026-11-05", "Cobro de servicios", "7777.77", "Movimiento de otra empresa")

PERIODO_CONTROL = (date(2026, 10, 26), date(2026, 10, 30))
PERIODO_VISUAL = (date(2026, 11, 1), date(2026, 11, 30))


# ==================================================
# Resultados esperados: se calculan aquí, a partir de las listas, sin usar el servicio de balances.
# ==================================================

def _signo(concepto, importe):
    return Decimal(importe) if CONCEPTOS[concepto] == INGRESO else -Decimal(importe)


def esperado(desde, hasta):
    movimientos = CONTROL + VISUALIZACION
    cuentas = {}
    for nombre, _ in CUENTAS:
        propios = [m for m in movimientos if m[0] == nombre]
        antes = [m for m in propios if date.fromisoformat(m[1]) < desde]
        dentro = [m for m in propios if desde <= date.fromisoformat(m[1]) <= hasta]
        opening = sum((_signo(m[2], m[3]) for m in antes), Decimal("0.00"))
        income = sum((Decimal(m[3]) for m in dentro if CONCEPTOS[m[2]] == INGRESO), Decimal("0.00"))
        expense = sum((Decimal(m[3]) for m in dentro if CONCEPTOS[m[2]] == EGRESO), Decimal("0.00"))
        closing = opening + income - expense
        cuentas[nombre] = {"openingBalance": opening, "totalIncome": income, "totalExpense": expense,
                           "profit": income - expense, "closingBalance": closing, "isInRed": closing < 0,
                           "movimientos": len(dentro)}

    def total(campo):
        return sum((c[campo] for c in cuentas.values()), Decimal("0.00"))

    general = {k: total(k) for k in ("openingBalance", "totalIncome", "totalExpense", "profit", "closingBalance")}
    general["isInRed"] = general["closingBalance"] < 0
    general["accountsInRed"] = sum(1 for c in cuentas.values() if c["isInRed"])

    dentro = [m for m in movimientos if desde <= date.fromisoformat(m[1]) <= hasta]
    puntos, saldo, dia = [], general["openingBalance"], desde
    while dia <= hasta:
        del_dia = [m for m in dentro if m[1] == dia.isoformat()]
        income = sum((Decimal(m[3]) for m in del_dia if CONCEPTOS[m[2]] == INGRESO), Decimal("0.00"))
        expense = sum((Decimal(m[3]) for m in del_dia if CONCEPTOS[m[2]] == EGRESO), Decimal("0.00"))
        saldo += income - expense
        puntos.append({"date": dia.isoformat(), "totalIncome": income, "totalExpense": expense,
                       "net": income - expense, "balance": saldo})
        dia += timedelta(days=1)
    return {"fromDate": desde.isoformat(), "toDate": hasta.isoformat(), "cuentas": cuentas, "general": general,
            "puntos": puntos}


def a_texto(valor):
    if isinstance(valor, Decimal):
        return f"{valor:.2f}"
    if isinstance(valor, dict):
        return {k: a_texto(v) for k, v in valor.items()}
    if isinstance(valor, list):
        return [a_texto(v) for v in valor]
    return valor


def estadisticas():
    desde, hasta = PERIODO_VISUAL
    dias = {m[1] for m in VISUALIZACION}
    todos = {(desde + timedelta(days=i)).isoformat() for i in range((hasta - desde).days + 1)}
    por_dia = Counter((m[1], CONCEPTOS[m[2]]) for m in VISUALIZACION)
    ahorro = sorted(m[1] for m in VISUALIZACION if m[0] == "Ahorro")
    return {
        "periodo": f"{desde.isoformat()} a {hasta.isoformat()}",
        "cuentas": len(CUENTAS),
        "conceptos": dict(Counter(CONCEPTOS.values())),
        "movimientosActivosEnPeriodo": len(VISUALIZACION),
        "movimientosAnterioresAlPeriodo": len(CONTROL),
        "movimientosInactivos": 1,
        "diasConMovimientos": len(dias),
        "diasSinMovimientos": sorted(todos - dias),
        "diasConIngresoYEgreso": sorted(d for d in dias if por_dia[(d, INGRESO)] and por_dia[(d, EGRESO)]),
        "ahorroPrimerMovimiento": ahorro[0],
        "movimientosPorCuenta": dict(Counter(m[0] for m in VISUALIZACION)),
        "conceptosUsados": dict(Counter(m[2] for m in VISUALIZACION)),
        "importeMinimo": f"{min(Decimal(m[3]) for m in VISUALIZACION):.2f}",
        "importeMaximo": f"{max(Decimal(m[3]) for m in VISUALIZACION):.2f}",
    }


# ==================================================
# API
# ==================================================

def gql(query, variables=None, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    body = json.dumps({"query": query, "variables": variables or {}}).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request(API, body, headers)) as response:
            return json.loads(response.read())
    except urllib.error.HTTPError as error:
        return json.loads(error.read())


def ok(response, campo):
    if response.get("errors"):
        raise RuntimeError(f"{campo}: {response['errors'][0]['message']}")
    return response["data"][campo]


LOGIN = "mutation($e: String!, $p: String!) { login(input: {email: $e, password: $p}) { token } }"
CREATE_TX = """mutation($k: String!, $a: ID!, $c: ID!, $t: TransactionType!, $m: Decimal!, $d: Time, $s: String) {
  createTransaction(input: {idempotencyKey: $k, accountId: $a, conceptId: $c, transactionType: $t, amount: $m,
  transactionDate: $d, shortDescription: $s}) { id } }"""


def login(correo):
    r = gql(LOGIN, {"e": correo, "p": PASSWORD})
    return None if r.get("errors") else r["data"]["login"]["token"]


def token_de(nombre):
    return login(USUARIOS[nombre][0])


def crear_empresa(nombre, admin, correo):
    company = ok(gql("mutation($n: String!) { createCompany(input: {name: $n}) { id } }", {"n": nombre}),
                 "createCompany")["id"]
    ok(gql("""mutation($c: ID!, $n: String!, $e: String!, $p: String!) {
      createCompanyAdmin(input: {companyId: $c, name: $n, email: $e, password: $p}) { id } }""",
           {"c": company, "n": admin, "e": correo, "p": PASSWORD}), "createCompanyAdmin")
    return company, login(correo)


def crear_catalogo(token, company, cuentas, conceptos):
    q = """mutation($c: ID!, $t: ConceptType!, $n: String!) {
      createConcept(input: {companyId: $c, conceptType: $t, name: $n}) { id } }"""
    ids_c = {n: ok(gql(q, {"c": company, "t": CONCEPTOS[n], "n": n}, token), "createConcept")["id"]
             for n in conceptos}
    q = """mutation($c: ID!, $t: AccountType!, $n: String!) {
      createAccount(input: {companyId: $c, accountType: $t, name: $n}) { id } }"""
    ids_a = {n: ok(gql(q, {"c": company, "t": t, "n": n}, token), "createAccount")["id"] for n, t in cuentas}
    q = "mutation($a: ID!, $c: ID!) { assignConceptToAccount(input: {accountId: $a, conceptId: $c}) { id } }"
    for cuenta_id in ids_a.values():
        for concepto_id in ids_c.values():
            ok(gql(q, {"a": cuenta_id, "c": concepto_id}, token), "assignConceptToAccount")
    return ids_a, ids_c


def registrar(token, ids_a, ids_c, movimiento):
    cuenta, fecha, concepto, importe, descripcion = movimiento
    variables = {"k": str(uuid.uuid4()), "a": ids_a[cuenta], "c": ids_c[concepto], "t": CONCEPTOS[concepto],
                 "m": importe, "d": fecha + HORA, "s": descripcion}
    return ok(gql(CREATE_TX, variables, token), "createTransaction")["id"]


def cargar():
    if token_de("Valeria"):
        print(f"{EMPRESA} ya existe; no se crea nada (usa --restaurar para quitar movimientos agregados).")
        return
    company, valeria = crear_empresa(EMPRESA, "Valeria", USUARIOS["Valeria"][0])
    ids_a, ids_c = crear_catalogo(valeria, company, CUENTAS, CONCEPTOS)
    for movimiento in CONTROL + VISUALIZACION:
        registrar(valeria, ids_a, ids_c, movimiento)
    inactivo = registrar(valeria, ids_a, ids_c, INACTIVO)
    ok(gql("mutation($id: ID!) { deleteTransaction(id: $id) { id isActive } }", {"id": inactivo}, valeria),
       "deleteTransaction")

    roles = {r["code"]: r["id"] for r in ok(gql("{ roles { id code } }", token=valeria), "roles")}
    q = """mutation($c: ID!, $n: String!, $e: String!, $p: String!, $r: ID!) {
      createCompanyUser(input: {companyId: $c, name: $n, email: $e, password: $p, roleId: $r}) { id } }"""
    for nombre, (correo, rol) in USUARIOS.items():
        if rol != "ADMINISTRADOR":
            ok(gql(q, {"c": company, "n": nombre, "e": correo, "p": PASSWORD, "r": roles[rol]}, valeria),
               "createCompanyUser")

    ajena, beto = crear_empresa(EMPRESA_AJENA, *ADMIN_AJENA)
    ids_a, ids_c = crear_catalogo(beto, ajena, [("Cuenta ajena", "DEBIT")], ["Cobro de servicios"])
    registrar(beto, ids_a, ids_c, AJENO)
    print(f"{EMPRESA} creada (companyId {company}) con {len(CONTROL) + len(VISUALIZACION)} movimientos activos "
          f"y 1 inactivo. {EMPRESA_AJENA}: companyId {ajena}.")


# ==================================================
# Restaurar: anula (deleteTransaction) los movimientos activos que no forman parte del conjunto.
# ==================================================

def ids_de_cuentas(token):
    company = ok(gql("{ me { companyId } }", token=token), "me")["companyId"]
    cuentas = ok(gql("query($c: ID!) { accounts(companyId: $c) { id name } }", {"c": company}, token), "accounts")
    return {c["name"]: c["id"] for c in cuentas}


def movimientos_activos(token):
    q = """query($o: Int!) { transactions(limit: 100, offset: $o) {
      id accountId transactionType amount transactionDate isActive } }"""
    filas, offset = [], 0
    while True:
        pagina = ok(gql(q, {"o": offset}, token), "transactions")
        filas += pagina
        if len(pagina) < 100:
            return [f for f in filas if f["isActive"]]
        offset += 100


def restaurar():
    valeria = token_de("Valeria")
    if not valeria:
        raise SystemExit(f"{EMPRESA} no existe: ejecuta primero el script sin argumentos.")
    nombres = {v: k for k, v in ids_de_cuentas(valeria).items()}
    pendientes = Counter((m[0], m[1], CONCEPTOS[m[2]], f"{Decimal(m[3]):.2f}") for m in CONTROL + VISUALIZACION)
    anulados = 0
    for fila in sorted(movimientos_activos(valeria), key=lambda f: int(f["id"])):
        clave = (nombres[fila["accountId"]], fila["transactionDate"][:10], fila["transactionType"],
                 f"{Decimal(fila['amount']):.2f}")
        if pendientes[clave] > 0:
            pendientes[clave] -= 1
            continue
        ok(gql("mutation($id: ID!) { deleteTransaction(id: $id) { id } }", {"id": fila["id"]}, valeria),
           "deleteTransaction")
        anulados += 1
    faltan = +pendientes
    print(f"Restaurado: {anulados} movimiento(s) agregados fueron anulados.")
    if faltan:
        raise SystemExit(f"Faltan movimientos del conjunto (¿se eliminaron a mano?): {dict(faltan)}. "
                         "Reinicia la base con docker compose down -v y vuelve a cargar.")


# ==================================================
# Verificar: compara generalBalance y companyFinancialSeries con los esperados.
# ==================================================

GENERAL = """query($f: Date!, $t: Date!) {
  generalBalance(fromDate: $f, toDate: $t) { openingBalance totalIncome totalExpense profit closingBalance isInRed
    accountsInRed accounts { accountName openingBalance totalIncome totalExpense profit closingBalance isInRed } }
  companyFinancialSeries(fromDate: $f, toDate: $t) { openingBalance closingBalance
    points { date totalIncome totalExpense net balance } }
}"""


def verificar():
    token = token_de("Pedro")  # rol CONSULTA: también puede leer
    fallos = []
    for desde, hasta in (PERIODO_CONTROL, PERIODO_VISUAL):
        esp = a_texto(esperado(desde, hasta))
        respuesta = gql(GENERAL, {"f": desde.isoformat(), "t": hasta.isoformat()}, token)
        data, serie = ok(respuesta, "generalBalance"), ok(respuesta, "companyFinancialSeries")
        etiqueta = f"{desde}..{hasta}"
        fallos += [f"{etiqueta} general.{k}" for k, v in esp["general"].items() if data[k] != v]
        reales = {c["accountName"]: c for c in data["accounts"]}
        for nombre, valores in esp["cuentas"].items():
            fallos += [f"{etiqueta} {nombre}.{k}" for k, v in valores.items()
                       if k != "movimientos" and reales[nombre][k] != v]
        if serie["points"] != esp["puntos"]:
            fallos.append(f"{etiqueta} companyFinancialSeries.points")
        if serie["closingBalance"] != esp["general"]["closingBalance"]:
            fallos.append(f"{etiqueta} companyFinancialSeries.closingBalance")
    print("Verificación:", "el API coincide con los esperados" if not fallos else f"DIFERENCIAS {fallos}")
    return not fallos


def guardar_esperados():
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    datos = {"empresa": EMPRESA, "estadisticas": estadisticas(),
             "control": a_texto(esperado(*PERIODO_CONTROL)), "visualizacion": a_texto(esperado(*PERIODO_VISUAL))}
    SALIDA.write_text(json.dumps(datos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def resumen():
    """Tablas en Markdown para datos_demo.md, calculadas desde las listas de este archivo."""
    print(json.dumps(estadisticas(), ensure_ascii=False, indent=2))
    for titulo, periodo in (("Control", PERIODO_CONTROL), ("Visualización", PERIODO_VISUAL)):
        esp = a_texto(esperado(*periodo))
        print(f"\n### {titulo}: {esp['fromDate']} a {esp['toDate']}\n")
        print("| Cuenta | Saldo inicial | Ingresos | Egresos | Saldo final | En rojo | Movs. |")
        print("|---|---:|---:|---:|---:|:---:|---:|")
        for nombre, c in esp["cuentas"].items():
            print(f"| {nombre} | {c['openingBalance']} | {c['totalIncome']} | {c['totalExpense']} | "
                  f"{c['closingBalance']} | {'Sí' if c['isInRed'] else 'No'} | {c['movimientos']} |")
        g = esp["general"]
        print(f"| **General** | {g['openingBalance']} | {g['totalIncome']} | {g['totalExpense']} | "
              f"{g['closingBalance']} | {'Sí' if g['isInRed'] else 'No'} | accountsInRed = {g['accountsInRed']} |")


if __name__ == "__main__":
    accion = sys.argv[1] if len(sys.argv) > 1 else ""
    if accion == "--resumen":
        resumen()
        raise SystemExit(0)
    if accion == "--restaurar":
        restaurar()
    elif accion != "--verificar":
        cargar()
    guardar_esperados()
    raise SystemExit(0 if verificar() else 1)

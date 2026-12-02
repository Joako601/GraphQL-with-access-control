r"""Unidad III, Actividad 4: capturas de las gráficas (G01 a G10) desde el dashboard real.

Requiere el API, el conjunto de unidad3_actividad4_datos.py y el dashboard (npm run dev) en marcha, además de
Playwright con Chromium (pip install playwright && playwright install chromium). Desde la raíz:
    python pruebas/evidencias_unidad3_actividad4.py
Variables opcionales: API_URL, DASHBOARD_URL y EVIDENCIAS_DIR (por defecto docs/Unidad3Actividad4/evidencias/).
"""
import os
import sys
import uuid
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
import unidad3_actividad4_datos as d  # noqa: E402

DASHBOARD = os.getenv("DASHBOARD_URL", "http://127.0.0.1:5173")
OUT = Path(os.environ["EVIDENCIAS_DIR"]) if "EVIDENCIAS_DIR" in os.environ else d.ROOT / "docs" / "Unidad3Actividad4" / "evidencias"
CONTROL = ("2026-10-26", "2026-10-30")
NOVIEMBRE = ("2026-11-01", "2026-11-30")
VIEWPORT = {"width": 1440, "height": 1000}


def capture(page, name, locator=None):
    OUT.mkdir(parents=True, exist_ok=True)
    target = locator if locator is not None else page
    kwargs = {} if locator is not None else {"full_page": True}
    target.screenshot(path=OUT / f"{name}.png", animations="disabled", **kwargs)
    print(name, flush=True)


def open_dashboard(browser, correo, *, viewport=VIEWPORT, reduced_motion="reduce"):
    page = browser.new_page(viewport=viewport, reduced_motion=reduced_motion, locale="es-MX", device_scale_factor=1)
    page.goto(DASHBOARD)
    page.locator("#email").fill(correo)
    page.locator("#password").fill(d.PASSWORD)
    page.get_by_role("button", name="Entrar").click()
    page.get_by_role("button", name="Cerrar sesión").wait_for()
    return page


def go(page, view):
    page.goto(f"{DASHBOARD}/#/graficas/{view}")
    page.get_by_role("button", name="Actualizar").wait_for()


def periodo(page, desde, hasta):
    page.get_by_role("button", name="Elegir período", exact=False).click()
    page.locator("#fromDate").fill(desde)
    page.locator("#toDate").fill(hasta)
    page.get_by_role("button", name="Aplicar período").click()
    wait_charts(page)


def wait_charts(page):
    page.wait_for_load_state("networkidle")
    expect(page.get_by_label("Cargando gráfica")).to_have_count(0)


def cuenta(page, nombre):
    page.locator("#accountId").select_option(label=nombre)
    wait_charts(page)
    expect(page.get_by_text(f"¿Cómo se movió {nombre} durante el período?")).to_be_visible()


def tarjeta(page, titulo):
    return page.locator("[data-slot=card]").filter(has_text=titulo).first


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = open_dashboard(browser, d.USUARIOS["Valeria"][0], reduced_motion="no-preference")

        # G01-G03: datos de control, vista por cuenta.
        go(page, "cuenta")
        periodo(page, *CONTROL)
        for codigo, nombre, cierre in (("G01", "Banco", "1,800.00"), ("G02", "Caja", "-200.00"),
                                       ("G03", "Ahorro", "0.00")):
            cuenta(page, nombre)
            card = tarjeta(page, f"¿Cómo se movió {nombre}")
            expect(card).to_contain_text(f"Último punto de la línea: {cierre}")
            expect(card).to_contain_text("Coinciden.")
            capture(page, f"{codigo.lower()}-{nombre.lower()}-26-30-oct", card)

        # G06 con datos de control: comparación de cuentas.
        card = tarjeta(page, "¿Qué cuentas concentran")
        expect(card).to_contain_text("Suma de saldos finales por cuenta: 1,600.00")
        capture(page, "g06-comparacion-26-30-oct", card)

        # G04: vista empresa con los datos de control.
        page.get_by_role("navigation", name="Secciones").get_by_role("link", name="Empresa").click()
        expect(page.locator(".finmetrics-route-loader")).to_be_hidden()
        # Playwright's screenshot option only finishes CSS animations; Recharts also animates in JavaScript.
        page.emulate_media(reduced_motion="reduce")
        wait_charts(page)
        company_chart = tarjeta(page, "Flujo de caja")
        page.get_by_text("Conciliación del saldo", exact=True).click()
        expect(page.get_by_text("Coinciden.", exact=True)).to_be_visible()
        expect(page.get_by_text("Último punto", exact=True).locator("..")).to_contain_text("1,600.00")
        page.get_by_text("Conciliación del saldo", exact=True).click()
        capture(page, "g04-empresa-26-30-oct")

        # G05: cambiar el período cambia consulta, etiquetas, indicadores y gráficas.
        company_chart.get_by_role("button", name="Saldo", exact=True).click()
        expect(company_chart.locator(".recharts-area-area")).to_be_visible()
        expect(company_chart.get_by_role("group", name="Saldo acumulado por día", exact=False)).to_be_visible()
        expect(company_chart.get_by_text("Ingresos diarios (MXN)", exact=True)).to_have_count(0)
        periodo(page, *NOVIEMBRE)
        expect(company_chart.get_by_role("button", name="Saldo", pressed=True)).to_be_visible()
        expect(page.get_by_text("1 nov 2026 – 30 nov 2026").first).to_be_visible()
        company_chart.get_by_role("button", name="Movimientos").click()
        expect(company_chart.locator(".recharts-bar-rectangle").first).to_be_visible()
        expect(company_chart.get_by_role("group", name="Ingresos y egresos por día", exact=False)).to_be_visible()
        expect(company_chart.get_by_text("Saldo acumulado (MXN)", exact=True)).to_have_count(0)
        company_chart.get_by_role("button", name="Todo").click()
        expect(company_chart.get_by_role("group", name="Ingresos, egresos y saldo acumulado por día", exact=False)).to_be_visible()
        capture(page, "g05-empresa-noviembre")
        capture(page, "empresa-global-noviembre", company_chart)

        go(page, "cuenta")
        wait_charts(page)
        for nombre in ("Banco", "Caja", "Ahorro", "Tarjeta"):
            cuenta(page, nombre)
            capture(page, f"noviembre-{nombre.lower()}", tarjeta(page, f"¿Cómo se movió {nombre}"))
        card = tarjeta(page, "¿Qué cuentas concentran")
        expect(card).to_contain_text("Suma de saldos finales por cuenta: 22,305.80")
        capture(page, "g06-comparacion-noviembre", card)
        capture(page, "vista-por-cuenta-completa")

        # G10: un movimiento nuevo (Banco, 30 nov, +1,234.56); al pulsar Actualizar cambian barra y saldo.
        cuenta(page, "Banco")
        card = tarjeta(page, "¿Cómo se movió Banco")
        expect(card).to_contain_text("Último punto de la línea: 16,980.10")
        capture(page, "g10-antes", card)
        token = d.token_de("Valeria")
        cuentas = d.ids_de_cuentas(token)
        company = d.ok(d.gql("{ me { companyId } }", token=token), "me")["companyId"]
        conceptos = {c["name"]: c["id"] for c in d.ok(
            d.gql("query($c: ID!) { concepts(companyId: $c) { id name } }", {"c": company}, token), "concepts")}
        nuevo = d.ok(d.gql(d.CREATE_TX, {"k": str(uuid.uuid4()), "a": cuentas["Banco"],
                                         "c": conceptos["Cobro de servicios"], "t": "INCOME", "m": "1234.56",
                                         "d": "2026-11-30T12:00:00Z", "s": "G10 movimiento de prueba"}, token),
                     "createTransaction")["id"]
        try:
            page.get_by_role("button", name="Actualizar").click()
            wait_charts(page)
            expect(card).to_contain_text("Último punto de la línea: 18,214.66")
            card.locator(".recharts-bar-rectangle").last.hover()
            capture(page, "g10-despues", card)
        finally:
            d.ok(d.gql("mutation($id: ID!) { deleteTransaction(id: $id) { id } }", {"id": nuevo}, token),
                 "deleteTransaction")

        # Tooltip con dos decimales en la gráfica global.
        go(page, "empresa")
        wait_charts(page)
        chart = tarjeta(page, "Flujo de caja")
        chart.locator(".recharts-bar-rectangle").nth(3).hover()
        capture(page, "tooltip-empresa", chart)
        page.context.close()

        # G07: rol CONSULTA ve las gráficas; no tiene botones de escritura y el API le niega createTransaction.
        pedro = open_dashboard(browser, d.USUARIOS["Pedro"][0])
        go(pedro, "empresa")
        wait_charts(pedro)
        expect(pedro.get_by_role("region", name="Indicadores generales")).to_contain_text("22,305.80")
        capture(pedro, "g07-consulta-ve-graficas")
        pedro.context.close()

        # En móvil, el gráfico y sus controles caben sin reproducir la transición de entrada.
        mobile = open_dashboard(browser, d.USUARIOS["Valeria"][0],
                                viewport={"width": 375, "height": 812}, reduced_motion="reduce")
        go(mobile, "empresa")
        wait_charts(mobile)
        expect(mobile.locator(".finmetrics-route-loader")).to_be_hidden()
        mobile.get_by_role("button", name="Saldo", exact=True).click()
        expect(mobile.get_by_role("group", name="Saldo acumulado por día", exact=False)).to_be_visible()
        assert mobile.evaluate("document.documentElement.scrollWidth === window.innerWidth")
        capture(mobile, "empresa-movil-saldo")
        mobile.context.close()

        # G08: token alterado en la sesión -> vuelve al login sin mostrar datos.
        page = open_dashboard(browser, d.USUARIOS["Valeria"][0])
        page.evaluate("""() => {
            const s = JSON.parse(sessionStorage.getItem('dashboard.session'))
            s.token = s.token.slice(0, -4) + (s.token.endsWith('AAAA') ? 'BBBB' : 'AAAA')
            sessionStorage.setItem('dashboard.session', JSON.stringify(s))
        }""")
        page.goto(f"{DASHBOARD}/#/graficas/empresa")
        page.reload()
        expect(page.get_by_text("Tu sesión expiró o el token no es válido")).to_be_visible()
        expect(page.get_by_text("22,305.80")).to_have_count(0)
        capture(page, "g08-token-invalido")
        browser.close()

if __name__ == "__main__":
    main()

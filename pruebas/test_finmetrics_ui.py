"""Pruebas del resumen y la navegación con la demo local. DASHBOARD_BROWSER=msedge usa Edge."""

import os
import re
import unittest

from playwright.sync_api import expect, sync_playwright

from evidencias_unidad3_actividad4 import DASHBOARD, open_dashboard
from unidad3_actividad4_datos import USUARIOS


class FinMetricsUI(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.playwright = sync_playwright().start()
        cls.addClassCleanup(cls.playwright.stop)
        cls.browser = cls.playwright.chromium.launch(channel=os.getenv("DASHBOARD_BROWSER"))
        cls.addClassCleanup(cls.browser.close)

    def open_demo(self, **options):
        page = open_dashboard(self.browser, USUARIOS["Valeria"][0], **options)
        self.addCleanup(page.context.close)
        return page

    def test_summary_and_sidebar(self):
        page = self.open_demo()
        expect(page.get_by_role("heading", name="Resumen financiero")).to_be_visible()
        expect(page.get_by_role("region", name="Indicadores generales")).to_contain_text("$22,305.80")
        expect(page.get_by_role("region", name="Entradas y salidas")).to_contain_text("$67,744.65")
        expect(page.get_by_role("heading", name="Detalle por cuenta")).to_be_visible()

        collapse = page.get_by_role("button", name="Contraer menú lateral")
        collapse.focus()
        collapse.press("Enter")
        expand = page.get_by_role("button", name="Expandir menú lateral")
        expect(expand).to_be_focused()
        expect(expand).to_have_attribute("aria-expanded", "false")

        sidebar = page.get_by_role("complementary")
        self.assertEqual(sidebar.evaluate("element => getComputedStyle(element).transitionDuration"), "0s")
        company = sidebar.get_by_role("link", name="Empresa")
        company.focus()
        expect(page.get_by_role("tooltip", name="Empresa")).to_be_visible()
        company.press("Enter")
        expect(page.get_by_role("heading", name="Gráficas de empresa")).to_be_visible()
        expect(company).to_have_attribute("aria-current", "page")
        page.reload()
        expect(expand).to_be_visible()
        expand.click()
        expect(collapse).to_have_attribute("aria-expanded", "true")

    def test_mobile_summary_without_horizontal_overflow(self):
        page = self.open_demo(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
        expect(page.get_by_role("heading", name="Resumen financiero")).to_be_visible()
        expect(page.get_by_role("heading", name="Detalle por cuenta")).to_be_visible()
        expect(page.get_by_role("button", name="Contraer menú lateral")).to_be_hidden()
        self.assertTrue(page.evaluate("document.documentElement.scrollWidth === window.innerWidth"))
        page.get_by_role("navigation", name="Secciones").get_by_role("link", name="Empresa").click()
        expect(page.get_by_role("heading", name="Gráficas de empresa")).to_be_visible()
        expect(page.locator(".finmetrics-route-loader")).to_be_hidden()
        page.reload()
        nav = page.get_by_role("navigation", name="Secciones")
        selected = nav.get_by_role("link", name="Empresa", exact=True)
        expect(page.get_by_role("heading", name="Gráficas de empresa")).to_be_visible()
        self.assertTrue(selected.evaluate("""link => {
          const item = link.getBoundingClientRect();
          const viewport = link.parentElement.getBoundingClientRect();
          return item.left >= viewport.left - 1 && item.right <= viewport.right + 1;
        }"""))

    def test_tablet_summary_keeps_amounts_intact(self):
        page = self.open_demo(viewport={"width": 774, "height": 780}, reduced_motion="reduce")
        metrics = page.get_by_role("region", name="Indicadores generales")
        income = metrics.get_by_text("$88,450.45", exact=True)
        expect(income).to_be_visible()
        self.assertEqual(income.evaluate("""element => {
          const range = document.createRange();
          range.selectNodeContents(element);
          return range.getClientRects().length;
        }"""), 1)
        expect(page.get_by_role("table")).to_be_visible()

    def test_logo_only_replays_between_sections(self):
        page = self.open_demo(reduced_motion="no-preference")
        page.evaluate("""() => {
          window.sectionTransitions = 0;
          document.addEventListener('animationstart', event => {
            if (event.animationName === 'finmetrics-route-cover') window.sectionTransitions++;
          });
        }""")
        sidebar = page.get_by_role("complementary")
        loader = page.locator(".finmetrics-route-loader")
        sidebar.get_by_role("link", name="Empresa", exact=True).click()
        expect(loader).to_be_visible()
        expect(loader).to_be_hidden()
        page.get_by_role("button", name="Movimientos", exact=True).click()
        page.get_by_role("button", name="Actualizar", exact=True).click()
        sidebar.get_by_role("link", name="Por cuenta", exact=True).click()
        expect(page.get_by_role("heading", name="Gráficas por cuenta")).to_be_visible()
        expect(loader).to_be_hidden()
        self.assertEqual(page.evaluate("window.sectionTransitions"), 1)

        sidebar.get_by_role("link", name="Usuarios", exact=True).click()
        expect(loader).to_be_visible()
        expect(loader).to_be_hidden()
        sidebar.get_by_role("link", name="Cuentas", exact=True).click()
        expect(sidebar.get_by_role("link", name="Cuentas", exact=True)).to_have_attribute("aria-current", "page")
        expect(loader).to_be_hidden()
        self.assertEqual(page.evaluate("window.sectionTransitions"), 2)

    def test_company_overview_syncs_daily_values(self):
        page = self.open_demo(reduced_motion="reduce")
        page.get_by_role("complementary").get_by_role("link", name="Empresa", exact=True).click()
        chart = page.get_by_role("group", name="Ingresos, egresos y saldo acumulado por día", exact=False)
        expect(chart.locator(".recharts-surface")).to_have_count(2)
        expect(chart.get_by_text("Egresos debajo de cero")).to_be_visible()
        chart.locator(".recharts-bar-rectangle path").nth(4).hover()
        expect(chart.get_by_text("Neto del día", exact=True)).to_be_visible()
        expect(chart.get_by_text("Saldo acumulado", exact=True)).to_be_visible()
        expect(chart.get_by_text("Ingresos", exact=True)).to_be_visible()
        expect(chart.get_by_text("Egresos", exact=True)).to_be_visible()

    def test_calendar_selects_and_applies_a_range(self):
        page = self.open_demo(reduced_motion="reduce")
        trigger = page.get_by_role("button", name=re.compile(r"Elegir período"))
        trigger.press("Enter")
        picker = page.get_by_role("dialog", name="Período de consulta")
        expect(picker).to_be_visible()
        picker.get_by_role("button", name=re.compile(r"\b3 de noviembre de 2026")).click()
        picker.get_by_role("button", name=re.compile(r"\b7 de noviembre de 2026")).click()
        expect(picker.get_by_label("Desde")).to_have_value("2026-11-03")
        expect(picker.get_by_label("Hasta")).to_have_value("2026-11-07")
        picker.get_by_role("button", name="Aplicar período").click()
        expect(picker).to_be_hidden()
        expect(trigger).to_have_text(re.compile(r"3 nov 2026.*7 nov 2026"))
        expect(page.get_by_role("status").filter(has_text="Consulta actualizada")).to_have_text("Consulta actualizada")
        trigger.press("Enter")
        picker.get_by_label("Hasta").fill("2026-11-02")
        picker.get_by_role("button", name="Aplicar período").click()
        expect(picker.get_by_role("alert")).to_contain_text("La fecha inicial")
        picker.press("Escape")
        expect(trigger).to_be_focused()
        expect(trigger).to_have_text(re.compile(r"3 nov 2026.*7 nov 2026"))

    def test_company_breakdown_and_amount_scale(self):
        page = self.open_demo(reduced_motion="reduce")
        page.get_by_role("complementary").get_by_role("link", name="Empresa", exact=True).click()
        expenses = page.get_by_role("region", name="Egresos por cuenta")
        expect(expenses).to_contain_text("$67,744.65")
        expect(expenses.locator(".expense-donut-segment")).to_have_count(4)
        self.assertEqual(expenses.evaluate("el => getComputedStyle(el).animationName"), "none")
        bridge = page.get_by_role("region", name="Del saldo inicial al final")
        expect(bridge.locator(".recharts-bar-rectangle")).to_have_count(4)
        metrics = page.get_by_role("region", name="Indicadores generales")
        sizes = metrics.locator("dd > span:first-child").evaluate_all(
            "values => values.map(value => getComputedStyle(value).fontSize)"
        )
        self.assertEqual((len(sizes), len(set(sizes))), (4, 1))
        page.get_by_text("Conciliación del saldo", exact=True).press("Enter")
        expect(page.get_by_text("Último punto", exact=True).locator("..")).to_contain_text("$22,305.80")

    def test_login_flux_lines_animate_and_follow_pointer(self):
        page = self.browser.new_page(viewport={"width": 1440, "height": 900})
        self.addCleanup(page.context.close)
        page.add_init_script("""(() => {
          const update = WebGL2RenderingContext.prototype.uniform4f;
          WebGL2RenderingContext.prototype.uniform4f = function(...args) {
            if (this.canvas.classList.contains('login-flux-lines')) window.cursorPull = args[3];
            update.apply(this, args); };
        })()""")
        page.goto(DASHBOARD)
        canvas = page.locator(".login-flux-lines")
        page.wait_for_function("window.cursorPull === 0")
        self.assertNotEqual(canvas.screenshot(), canvas.screenshot())
        page.locator(".login-brand-panel").hover(position={"x": 170, "y": 170})
        page.wait_for_function("window.cursorPull > 0.3")
        page.emulate_media(reduced_motion="reduce")
        page.wait_for_function("matchMedia('(prefers-reduced-motion: reduce)').matches")
        self.assertEqual(canvas.screenshot(), canvas.screenshot())

    def test_login_visible_labels_and_password_toggle_on_mobile(self):
        page = self.browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
        self.addCleanup(page.context.close)
        page.goto(DASHBOARD)
        expect(page.get_by_role("heading", name="Inicia sesión")).to_be_visible()
        expect(page.get_by_role("button", name="Entrar", exact=True)).to_be_visible()
        expect(page.get_by_label("Correo electrónico")).to_be_visible()
        password = page.get_by_label("Contraseña", exact=True)
        expect(password).to_have_attribute("type", "password")
        page.get_by_role("button", name="Mostrar contraseña").click()
        expect(password).to_have_attribute("type", "text")
        page.get_by_role("button", name="Ocultar contraseña").click()
        expect(password).to_have_attribute("type", "password")
        self.assertTrue(page.evaluate("document.documentElement.scrollWidth === window.innerWidth"))


if __name__ == "__main__":
    unittest.main()

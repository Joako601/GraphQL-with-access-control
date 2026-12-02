r"""Genera «Evidencias Unidad III Actividad 4 - Graficas.pdf» con G01 a G10.

Toma los resultados de evidencias/resultados.json (pruebas/unidad3_actividad4_evidencias.py) y las capturas de
evidencias/*.png (pruebas/evidencias_unidad3_actividad4.py). Vuelve a ejecutar ambos scripts antes si cambian
los datos o la interfaz.
    pip install playwright && playwright install chromium
    python docs/Unidad3Actividad4/generar_evidencias.py
"""
import html
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

AQUI = Path(__file__).resolve().parent
EVID = AQUI / "evidencias"
DESTINO = AQUI / "Evidencias Unidad III Actividad 4 - Graficas.pdf"

# Capturas de cada caso (en orden) y qué muestran.
CAPTURAS = {
    "G01": [("g01-banco-26-30-oct.png", "Banco, 26–30 oct: la línea termina en 1,800.00 y coincide con accountBalance.")],
    "G02": [("g02-caja-26-30-oct.png", "Caja, 26–30 oct: termina en −200.00, con puntos rojos, franja bajo cero y etiqueta «Terminó en números rojos».")],
    "G03": [("g03-ahorro-26-30-oct.png", "Ahorro, 26–30 oct: cinco días en 0.00 y aviso «Sin movimientos en el período».")],
    "G04": [("g04-empresa-26-30-oct.png", "Vista Empresa, 26–30 oct: indicadores y línea global que termina en 1,600.00.")],
    "G05": [("g04-empresa-26-30-oct.png", "Antes: 26–30 oct."),
            ("g05-empresa-noviembre.png", "Después: 1–30 nov. Cambian período, indicadores y gráficas.")],
    "G06": [("g06-comparacion-26-30-oct.png", "26–30 oct: suma de saldos finales 1,600.00 = generalBalance.closingBalance."),
            ("g06-comparacion-noviembre.png", "1–30 nov: suma de saldos finales 22,305.80 = generalBalance.closingBalance.")],
    "G07": [("g07-consulta-ve-graficas.png", "Pedro (rol CONSULTA) ve las gráficas. El API le niega createTransaction (ver resultado).")],
    "G08": [("g08-token-invalido.png", "Con un token alterado, el dashboard vuelve al login sin mostrar datos.")],
    "G09": [],
    "G10": [("g10-antes.png", "Antes: Banco, 1–30 nov, saldo final 16,980.10."),
            ("g10-despues.png", "Después de registrar +1,234.56 el 30 nov y pulsar Actualizar: saldo final 18,214.66.")],
}
ADICIONALES = [
    ("noviembre-tarjeta.png", "Tarjeta, noviembre: cuenta que termina en rojo (−20,413.20)."),
    ("noviembre-ahorro.png", "Ahorro, noviembre: sin movimientos del 1 al 15."),
    ("tooltip-empresa.png", "Tooltip de la gráfica global con dos decimales y MXN."),
    ("empresa-movil-saldo.png", "Vista Empresa en pantalla de teléfono (375 px)."),
]

CSS = """
@page { size: Letter; margin: 14mm; }
body { font-family: "Helvetica Neue", Arial, sans-serif; font-size: 10pt; line-height: 1.4; color: #1f2937; }
h1 { font-size: 19pt; color: #1b3a4b; border-bottom: 3px solid #2a8fb5; padding-bottom: 6px; margin: 0 0 10px; }
h2 { font-size: 13pt; color: #fff; background: #1b3a4b; padding: 4px 8px; margin: 0 0 8px; }
.caso { break-before: page; }
table { border-collapse: collapse; width: 100%; margin: 6px 0; font-size: 9pt; }
th { background: #1b3a4b; color: #fff; text-align: left; }
th, td { border: 1px solid #cbd5e1; padding: 3px 6px; vertical-align: top; }
tr:nth-child(even) td { background: #eef4f7; }
.ok { color: #047857; font-weight: 700; } .falla { color: #b91c1c; font-weight: 700; }
pre { background: #f1f5f9; padding: 6px 8px; font-size: 8pt; white-space: pre-wrap; word-break: break-word; margin: 4px 0; }
figure { margin: 8px 0; break-inside: avoid; }
img { display: block; max-width: 100%; max-height: 150mm; margin: 0 auto; border: 1px solid #cbd5e1; }
figcaption { font-size: 8.5pt; color: #475569; text-align: center; margin-top: 3px; }
code { font-family: "DejaVu Sans Mono", monospace; font-size: 8.5pt; }
"""


def esc(texto):
    return html.escape(str(texto))


def bloque_json(valor):
    return f"<pre>{esc(json.dumps(valor, ensure_ascii=False, indent=2))}</pre>"


def figura(nombre, pie):
    ruta = EVID / nombre
    if not ruta.exists():
        return f"<p class='falla'>Falta la captura {esc(nombre)}</p>"
    return f'<figure><img src="{ruta.as_uri()}"><figcaption>{esc(pie)}</figcaption></figure>'


def documento():
    resultados = json.loads((EVID / "resultados.json").read_text(encoding="utf-8"))
    aprobados = sum(r["resultado"] == "OK" for r in resultados)
    filas = "".join(
        f"<tr><td>{esc(r['caso'])}</td><td>{esc(r['comprobacion'])}</td>"
        f"<td class='{'ok' if r['resultado'] == 'OK' else 'falla'}'>{esc(r['resultado'])}</td></tr>"
        for r in resultados)
    partes = [f"""
<h1>Evidencias · Unidad III, Actividad 4<br><small>Visualización gráfica de información financiera</small></h1>
<table>
<tr><th colspan="2">Datos de la entrega</th></tr>
<tr><td>Proyecto</td><td>Sistema General de Ingresos · GraphQL con control de acceso</td></tr>
<tr><td>Integrantes</td><td>Joaquín Uriona, Mateo Martin, Fernando Castro Hernández, Ariff Medina</td></tr>
<tr><td>Fecha</td><td>1 de diciembre de 2026</td></tr>
<tr><td>Repositorio</td><td>https://github.com/Joako601/GraphQL-with-access-control</td></tr>
<tr><td>Entorno</td><td>Base PostgreSQL nueva, conjunto de <code>datos_demo.md</code> cargado con
<code>python pruebas/unidad3_actividad4_datos.py</code>; dashboard en <code>npm run dev</code></td></tr>
<tr><td>Cómo se obtuvieron</td><td>Resultados: <code>python pruebas/unidad3_actividad4_evidencias.py</code> (GraphQL).
Capturas: <code>python pruebas/evidencias_unidad3_actividad4.py</code> (Playwright sobre el dashboard).
Pruebas unitarias: <code>python -m unittest pruebas.test_unidad3_actividad4_series</code>.</td></tr>
</table>
<h2 style="margin-top:14px">Resumen: {aprobados}/{len(resultados)} casos OK</h2>
<table><tr><th>Caso</th><th>Comprobación</th><th>Resultado</th></tr>{filas}</table>
<p>G01, G02, G03, G04, G06 y G09 también están automatizados sin base de datos en
<code>pruebas/test_unidad3_actividad4_series.py</code>. Los valores esperados salen de <code>datos_demo.md</code>.</p>
"""]
    for r in resultados:
        figuras = "".join(figura(n, p) for n, p in CAPTURAS.get(r["caso"], []))
        if not figuras:
            figuras = "<p>Este caso no tiene pantalla: el rechazo ocurre en el API y la respuesta completa está arriba.</p>"
        partes.append(f"""
<section class="caso">
<h2>{esc(r['caso'])} · {esc(r['comprobacion'])} — <span>{esc(r['resultado'])}</span></h2>
<table><tr><th style="width:50%">Esperado</th><th>Obtenido</th></tr>
<tr><td>{bloque_json(r['esperado'])}</td><td>{bloque_json(r['obtenido'])}</td></tr></table>
{figuras}
</section>""")
    extra = "".join(figura(n, p) for n, p in ADICIONALES)
    partes.append(f'<section class="caso"><h2>Capturas adicionales</h2>{extra}</section>')
    return (f'<!doctype html><html lang="es"><head><meta charset="utf-8"><style>{CSS}</style></head>'
            f'<body>{"".join(partes)}</body></html>')


def main():
    temporal = AQUI / ".evidencias.html"
    temporal.write_text(documento(), encoding="utf-8")
    try:
        with sync_playwright() as p:
            navegador = p.chromium.launch()
            pagina = navegador.new_page()
            pagina.goto(temporal.as_uri())
            pagina.wait_for_load_state("networkidle")
            pagina.pdf(path=str(DESTINO), format="Letter", print_background=True,
                       display_header_footer=True, header_template="<span></span>",
                       footer_template='<div style="font-size:8px;width:100%;text-align:center;color:#64748b">'
                                       'Evidencias Unidad III Actividad 4 · <span class="pageNumber"></span> / '
                                       '<span class="totalPages"></span></div>',
                       margin={"top": "14mm", "bottom": "16mm", "left": "14mm", "right": "14mm"})
            navegador.close()
    finally:
        temporal.unlink(missing_ok=True)
    print(DESTINO)


if __name__ == "__main__":
    main()

r"""Convierte reporte_actividad_15.md en reporte_actividad_15_equipo.pdf (Chromium de Playwright).

    pip install markdown playwright && playwright install chromium
    python docs/Unidad3Actividad4/generar_reporte.py
"""
from pathlib import Path

import markdown
from playwright.sync_api import sync_playwright

AQUI = Path(__file__).resolve().parent
ORIGEN = AQUI / "reporte_actividad_15.md"
DESTINO = AQUI / "reporte_actividad_15_equipo.pdf"

CSS = """
@page { size: Letter; margin: 16mm 16mm 18mm; }
body { font-family: "Helvetica Neue", Arial, sans-serif; font-size: 10pt; line-height: 1.4; color: #1f2937; }
h1 { font-size: 17pt; color: #1b3a4b; border-bottom: 3px solid #2a8fb5; padding-bottom: 6px; margin: 0 0 10px; }
h2 { font-size: 12.5pt; color: #fff; background: #1b3a4b; padding: 4px 8px; margin: 16px 0 8px; }
h3 { font-size: 11pt; color: #1f7a99; margin: 12px 0 4px; break-after: avoid; }
table { border-collapse: collapse; width: 100%; margin: 6px 0; font-size: 9pt; break-inside: avoid; }
th { background: #1b3a4b; color: #fff; text-align: left; }
th, td { border: 1px solid #cbd5e1; padding: 3px 6px; vertical-align: top; }
tr:nth-child(even) td { background: #eef4f7; }
code { font-family: "DejaVu Sans Mono", monospace; font-size: 8.5pt; background: #f1f5f9; padding: 0 2px; }
pre { background: #f1f5f9; padding: 8px; font-size: 8.5pt; break-inside: avoid; }
pre code { background: none; }
img { display: block; max-width: 100%; max-height: 82mm; margin: 6px auto; border: 1px solid #cbd5e1; break-inside: avoid; }
ul, ol { margin: 4px 0; padding-left: 20px; }
li { margin: 2px 0; }
p { margin: 4px 0; }
"""


def main():
    cuerpo = markdown.markdown(ORIGEN.read_text(encoding="utf-8"), extensions=["tables", "fenced_code"])
    html = f'<!doctype html><html lang="es"><head><meta charset="utf-8"><style>{CSS}</style></head><body>{cuerpo}</body></html>'
    temporal = AQUI / ".reporte.html"
    temporal.write_text(html, encoding="utf-8")
    try:
        with sync_playwright() as p:
            navegador = p.chromium.launch()
            pagina = navegador.new_page()
            pagina.goto(temporal.as_uri())
            pagina.pdf(path=str(DESTINO), format="Letter", print_background=True,
                       display_header_footer=True, header_template="<span></span>",
                       footer_template='<div style="font-size:8px;width:100%;text-align:center;color:#64748b">'
                                       'Reporte Actividad 15 · <span class="pageNumber"></span> / '
                                       '<span class="totalPages"></span></div>',
                       margin={"top": "16mm", "bottom": "18mm", "left": "16mm", "right": "16mm"})
            navegador.close()
    finally:
        temporal.unlink(missing_ok=True)
    print(DESTINO)


if __name__ == "__main__":
    main()

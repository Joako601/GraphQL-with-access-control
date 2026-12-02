# Evidencias G01 a G10 · Unidad III, Actividad 4

Base de laboratorio nueva, conjunto de [`datos_demo.md`](datos_demo.md) cargado con `python pruebas/unidad3_actividad4_datos.py`.

Versión en PDF: [`Evidencias Unidad III Actividad 4 - Graficas.pdf`](<Evidencias Unidad III Actividad 4 - Graficas.pdf>). Las capturas corresponden a la interfaz FinMetrics actual.

Cómo se generaron:

- **API:** `python pruebas/unidad3_actividad4_evidencias.py` ejecuta G01 a G10 por GraphQL y guarda [`evidencias/resultados.json`](evidencias/resultados.json) (sin tokens). Resultado: **10/10 casos OK**.
- **Backend sin base de datos:** `python -m unittest pruebas.test_unidad3_actividad4_series -v` automatiza G01, G02, G03, G04, G06 y G09, además de reglas de período, `Decimal`, permisos y la comprobación contra el balance (13 pruebas, OK).
- **Dashboard:** `python pruebas/evidencias_unidad3_actividad4.py` (Playwright) abre el dashboard, cambia período y cuenta, comprueba los textos y toma las capturas de `evidencias/`.

| Caso | Comprobación | Esperado | Obtenido | Automatizado | Evidencia |
|---|---|---|---|---|---|
| G01 | Banco del 26 al 30 | La línea termina en 1,800.00 | Último punto 1800.00 = `accountBalance.closingBalance` 1800.00 | Unittest + API | [captura](evidencias/g01-banco-26-30-oct.png) |
| G02 | Caja del 26 al 30 | Termina en −200.00 y se marca en rojo | Último punto −200.00, `isInRed = true`; puntos rojos bajo cero, franja roja y etiqueta «Terminó en números rojos» | Unittest + API | [captura](evidencias/g02-caja-26-30-oct.png) |
| G03 | Ahorro sin movimientos | Fechas con cero o estado vacío; saldo final 0.00 | 5 puntos en 0.00, aviso «Sin movimientos en el período», saldo final 0.00 | Unittest + API | [captura](evidencias/g03-ahorro-26-30-oct.png) |
| G04 | Empresa completa | La línea global termina en 1,600.00 | 4500.00 → 3300.00 → 2300.00 → 1600.00 → 1600.00; `generalBalance.closingBalance` 1600.00 | Unittest + API | [captura](evidencias/g04-empresa-26-30-oct.png) |
| G05 | Cambiar el período | Cambian consulta, etiquetas, indicadores y gráficas | 26–30 oct: 5 puntos, ingresos 3,500.00, cierre 1,600.00 → 1–30 nov: 30 puntos, ingresos 88,450.45, cierre 22,305.80 | API + Playwright | [antes](evidencias/g04-empresa-26-30-oct.png) · [después](evidencias/g05-empresa-noviembre.png) |
| G06 | Comparar cuentas | Suma de cierres = cierre general | Oct: 1800.00 − 200.00 + 0 + 0 = 1600.00. Nov: 16,980.10 + 22,149.45 + 3,589.45 − 20,413.20 = 22,305.80 = `generalBalance.closingBalance` = último punto global | Unittest + API | [oct](evidencias/g06-comparacion-26-30-oct.png) · [nov](evidencias/g06-comparacion-noviembre.png) |
| G07 | Rol Consulta | Ve las gráficas y no escribe movimientos | Pedro (CONSULTA) lee `companyFinancialSeries` (22,305.80); `createTransaction` → «Permiso denegado: el rol CONSULTA no tiene el permiso transactions.write» | API + Playwright | [captura](evidencias/g07-consulta-ve-graficas.png) |
| G08 | Sin token o token inválido | No se muestran datos | Sin token: «Falta el token…», `data: null`. Token alterado: «El token no es válido o ya venció», `data: null`. El dashboard vuelve al login con aviso | API + Playwright | [captura](evidencias/g08-token-invalido.png) |
| G09 | Cuenta de otra empresa | Se rechaza sin revelar información | «Cuenta no disponible», el mismo mensaje que para un ID inexistente; la respuesta no contiene «Cuenta ajena» ni 7,777.77 | Unittest + API | [`resultados.json`](evidencias/resultados.json) |
| G10 | Nuevo movimiento válido | Al actualizar cambian la barra y el saldo | Banco, 30 nov, ingreso 1,234.56: barra de ingresos del 30 nov 0.00 → 1,234.56; saldo final 16,980.10 → 18,214.66. Al anularlo vuelve a 16,980.10 | API + Playwright | [antes](evidencias/g10-antes.png) · [después](evidencias/g10-despues.png) |

## Capturas adicionales

- Noviembre por cuenta: [Banco](evidencias/noviembre-banco.png), [Caja](evidencias/noviembre-caja.png), [Ahorro](evidencias/noviembre-ahorro.png) (sin movimientos del 1 al 15), [Tarjeta](evidencias/noviembre-tarjeta.png) (termina en rojo).
- [Vista «Por cuenta» completa](evidencias/vista-por-cuenta-completa.png) con el selector, la gráfica combinada y la comparación.
- [Vista Empresa en teléfono](evidencias/empresa-movil-saldo.png) y [gráfica global de noviembre](evidencias/empresa-global-noviembre.png).
- [Tooltip de la gráfica global](evidencias/tooltip-empresa.png): ingresos, egresos, neto y saldo del día con dos decimales y MXN.

## Movimiento inactivo

El egreso de 8,000.00 del 10 de noviembre (Banco) se registró y se anuló con `deleteTransaction`. En la serie global del 10 de noviembre solo aparece el ingreso de 1,420.00 de Caja, y el saldo final de Banco (16,980.10) coincide con el calculado sin ese movimiento. `--verificar` lo comprueba en cada ejecución.

## Diferencias pendientes

Ninguna: los valores obtenidos coinciden con los esperados de `datos_demo.md` en ambos períodos.

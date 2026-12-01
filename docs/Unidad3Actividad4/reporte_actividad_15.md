# Reporte técnico · Actividad 15 · Visualización gráfica de información financiera

> **Borrador.** Completa los campos entre corchetes y exporta a PDF como `reporte_actividad_15_equipo.pdf` (4 a 6 páginas). Inserta las capturas indicadas desde `docs/Unidad3Actividad4/evidencias/`.

## 1. Portada

| | |
|---|---|
| Proyecto | Sistema General de Ingresos · GraphQL con control de acceso |
| Unidad / actividad | Unidad III · Actividad 4 (Planeación: Actividad #15) |
| Integrantes | [Nombre 1], [Nombre 2], [Nombre 3], [Nombre 4] |
| Grupo | [Grupo] |
| Fecha | 1 de diciembre de 2026 |
| Repositorio | https://github.com/Joako601/GraphQL-with-access-control |

## 2. Implementación de la visualización

**Herramienta:** Recharts 3, integrada al dashboard React existente. Usamos `ComposedChart` para barras con línea y `BarChart` horizontal para la comparación.

**Flujo:**

```
Dashboard (React + Recharts)
  → GraphQL / Strawberry (Bearer token)
    → reglas, permisos y balances (leer_actor, exigir_permiso, balance_service, series_service)
      → psycopg (el proyecto usa SQL parametrizado, sin SQLAlchemy)
        → PostgreSQL (única fuente de verdad; el proyecto usa PostgreSQL desde la Unidad II)
```

- **Consulta que prepara los datos:** `accountFinancialSeries(accountId, fromDate, toDate)` y `companyFinancialSeries(fromDate, toDate)`, con el contrato del PDF (`FinancialPoint`, `AccountFinancialSeries`, `CompanyFinancialSeries`).
- **Dónde se agrupan los movimientos:** en PostgreSQL (`repositories/series_repository.py`): `SUM(amount)` de ingresos y egresos con `GROUP BY (transaction_date AT TIME ZONE 'UTC')::date`, solo movimientos activos de la empresa del token.
- **Dónde se valida el período:** `series_service.validar_periodo` exige `fromDate ≤ toDate` (misma regla que los balances) y como máximo 366 días. El dashboard valida antes de enviar.
- **Cómo llegan los puntos a la gráfica:** el servicio completa los días vacíos con 0.00 y acumula `balance = openingBalance + Σ net` con `Decimal`. El saldo inicial y el final salen del mismo `accountBalance`/`generalBalance`, y el servicio comprueba que el último punto sea igual a `closingBalance`. El cliente (`lib/series.ts`) convierte cada texto `Decimal` a número solo para la posición en el eje.
- **Parte de la herramienta:** `FinancialSeriesChart.tsx` y `AccountComparisonChart.tsx` dibujan barras, línea, ejes, tooltip y leyenda. No calculan totales de negocio.

## 3. Datos de prueba

Resumen de `datos_demo.md` (empresa ficticia «Empresa Demo Gráficas»):

- **Período principal:** del 1 al 30 de noviembre de 2026. **Control:** del 26 al 30 de octubre de 2026.
- **Cuentas:** Banco, Caja, Ahorro y Tarjeta. **Conceptos:** Venta de contado, Cobro de servicios e Intereses ganados (ingreso); Compra de insumos, Pago de nómina y Pago de renta (egreso).
- **Movimientos:** 44 activos en noviembre, en 25 días distintos; 6 anteriores al período (los de control); 1 inactivo.
- **Condiciones especiales:** Tarjeta termina en rojo (−20,413.20). Los domingos 1, 8, 15, 22 y 29 no tienen movimientos. Ahorro no tiene movimientos del 1 al 15. Hay 13 días con ingreso y egreso. El movimiento inactivo es un egreso de Banco de 8,000.00 del 10 de noviembre, anulado con `deleteTransaction`.
- **Totales esperados (noviembre):** saldo inicial 1,600.00, ingresos 88,450.45, egresos 67,744.65, profit 20,705.80, saldo final 22,305.80 y una cuenta en rojo. **Control:** saldo inicial 1,000.00, saldo final 1,600.00.
- **Reproducible:** `python pruebas/unidad3_actividad4_datos.py`. Los datos se escriben a mano, sin valores aleatorios, y los esperados se calculan con `Decimal` desde las listas del script.

## 4. Gráficas e interpretación

### 4.1 Movimientos y saldo acumulado por cuenta

*[Captura: `evidencias/noviembre-tarjeta.png` o `evidencias/g02-caja-26-30-oct.png`]*

1. **Pregunta:** ¿cómo se movió la cuenta durante el período, en qué días, si fue ingreso o egreso y si terminó en rojo?
2. **Datos:** `accountFinancialSeries.points` (`totalIncome`, `totalExpense` y `balance`) y `accountBalance.closingBalance`/`isInRed` en la misma petición.
3. **Conclusión:** Tarjeta solo registra egresos (ocho compras) y su saldo baja de 0.00 a −20,413.20, con los descensos más fuertes el 12 (5,230.00) y el 27 (4,310.20). Es la cuenta que necesita fondeo. Caja empieza noviembre en −200.00 y se recupera desde el 2 por las ventas diarias.
4. **Comprobación:** bajo la gráfica, «Último punto de la línea» se compara con `accountBalance.closingBalance` (G01: 1,800.00 y G02: −200.00, ambos «Coinciden»).

### 4.2 Comparación de balances por cuenta

*[Captura: `evidencias/g06-comparacion-noviembre.png`]*

1. **Pregunta:** ¿qué cuentas concentran los saldos positivos o negativos?
2. **Datos:** `generalBalance.accounts` (`openingBalance`, `closingBalance` e `isInRed`), ordenadas por `accountId`.
3. **Conclusión:** Caja (22,149.45) y Banco (16,980.10) concentran el saldo positivo, mientras que Tarjeta (−20,413.20) compensa casi toda la ganancia de Banco. Elegimos barras horizontales y no pastel porque hay saldos negativos.
4. **Comprobación:** la suma de cierres (16,980.10 + 22,149.45 + 3,589.45 − 20,413.20) es 22,305.80 = `generalBalance.closingBalance` (G06).

### 4.3 Gráfica global de la empresa

*[Captura: `evidencias/g05-empresa-noviembre.png`]*

1. **Pregunta:** ¿cómo se comportó la empresa en conjunto?
2. **Datos:** `companyFinancialSeries.points`, junto con los indicadores de `generalBalance`.
3. **Conclusión:** el saldo general sube de 1,600.00 a un máximo de 33,638.85 (21 de noviembre). Las quincenas de nómina (9 y 23) y las rentas (2 y 30) causan las caídas más visibles. El mes cierra con una ganancia de 20,705.80 y un saldo de 22,305.80.
4. **Comprobación:** la línea parte de `generalBalance.openingBalance` (1,600.00) y su último punto es `generalBalance.closingBalance` (22,305.80). Con los datos de control, la línea reproduce la tabla del PDF: 4,500 → 3,300 → 2,300 → 1,600 → 1,600 (G04).

## 5. Validación

| Caso | Esperado | Obtenido | Estado |
|---|---|---|---|
| G01 | Banco termina en 1,800.00 | 1,800.00 | OK |
| G02 | Caja termina en −200.00, en rojo | −200.00, `isInRed`, marcado en rojo | OK |
| G03 | Ahorro con ceros, saldo 0.00 | 5 días en 0.00 y aviso de vacío | OK |
| G04 | Global termina en 1,600.00 | 1,600.00 | OK |
| G05 | Cambia todo con el período | Fechas, 5 → 30 puntos, indicadores y gráficas | OK |
| G06 | Suma de cierres = general | 1,600.00 / 22,305.80 | OK |
| G07 | Consulta lee y no escribe | Lee las series; `createTransaction` → permiso denegado | OK |
| G08 | Sin token no hay datos | `data: null` y vuelta al login | OK |
| G09 | Cuenta ajena rechazada | «Cuenta no disponible», sin nombre ni importes | OK |
| G10 | La barra y el saldo cambian | 16,980.10 → 18,214.66 | OK |

Automatización: `pruebas/test_unidad3_actividad4_series.py` (G01, G02, G03, G04, G06 y G09 sin base de datos) y `pruebas/unidad3_actividad4_evidencias.py` (G01 a G10 contra el API, 10/10).

**Problemas encontrados y correcciones:**

- La serie y el balance de referencia son dos consultas: un movimiento registrado entre ambas podría desalinearlas. El servicio compara el último punto con `closingBalance`, reintenta una vez y, si sigue sin coincidir, responde con error en lugar de una gráfica inconsistente.
- La comprobación visible de la suma de cierres no podía usar float (0.1 + 0.2). Se implementó con centavos en `BigInt`.
- El período estaba dentro del resumen financiero. Se movió a `AppShell` para que un solo período alimente indicadores, tablas y gráficas, y «Actualizar» vuelve a consultar aunque las fechas no cambien (necesario para G10).
- Los egresos y los saldos negativos no podían distinguirse solo por el color. Se agregó rayado, puntos más grandes y rótulos «En rojo».

**Diferencias pendientes:** ninguna.

## 6. Trabajo del equipo

| Integrante | Aportación verificable |
|---|---|
| [Nombre 1] | [p. ej. query y servicio de series, pruebas unitarias] |
| [Nombre 2] | [p. ej. gráficas en el dashboard] |
| [Nombre 3] | [p. ej. datos de demostración y `datos_demo.md`] |
| [Nombre 4] | [p. ej. evidencias G01–G10, reporte e integración] |

## 7. Conclusión

La gráfica que mejor comunica la información es la **gráfica global combinada**: en una sola vista explica los cinco indicadores (de dónde sale el profit y cómo se llega al saldo final) y deja ver los días críticos (nóminas y rentas). La **comparación por cuenta** es la más útil para decidir, porque muestra de inmediato que Tarjeta compensa casi toda la ganancia de Banco.

**Limitaciones:** la agrupación diaria usa días UTC (igual que los balances), así que un movimiento capturado a las 23:00 hora de México cae en el día siguiente. Con períodos largos, 365 barras por serie se vuelven difíciles de leer.

**Antes de usar datos reales:** agregaríamos agrupación semanal o mensual para períodos largos, una zona horaria configurable por empresa, paginación o caché de las series y pruebas de carga con volúmenes reales.

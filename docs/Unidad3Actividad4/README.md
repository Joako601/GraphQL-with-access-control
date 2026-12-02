# Unidad III · Actividad 4 · Visualización gráfica de información financiera

El dashboard agrega la sección **Gráficas**, con dos vistas que comparten el login, la empresa del token y el período del resumen financiero:

```
Login
└── Aplicación
    ├── Financiero → Resumen            (#/financiero)
    ├── Gráficas
    │   ├── Por cuenta                  (#/graficas/cuenta)
    │   └── Empresa                     (#/graficas/empresa)
    └── Administración → Usuarios, Cuentas, Conceptos, Roles y permisos
```

- **Por cuenta (3.1).** Un selector de cuenta, cuyas opciones salen de `accounts` de la empresa del token. Incluye la gráfica combinada (barras de ingresos y egresos por día con la línea del saldo acumulado) y la comparación de saldo inicial y saldo final por cuenta.
- **Empresa (3.2).** Los indicadores de la actividad 1 (saldo inicial, ingresos, egresos, profit, saldo final, estado general y cuentas en rojo) y la gráfica global de movimientos con el saldo general acumulado.

Cada sección conserva el nombre de la empresa, el período con «Actualizar», MXN, los estados de carga, error y sin datos, y el cierre de sesión. El período vive una sola vez en `AppShell` (`hooks/usePeriod.ts`). Si se cambia en una sección, también aplica en las demás.

## Herramienta de visualización

**[Recharts](https://recharts.org) 3** (`ComposedChart` y `BarChart`), instalada en `dashboard/package.json`. La biblioteca solo dibuja. Los puntos llegan calculados por el backend y el cliente convierte los textos `Decimal` a número únicamente para la posición en el eje. Tooltips, etiquetas y comprobaciones usan el texto original del API, con dos decimales exactos.

Decisiones de presentación:

- Cada título es la pregunta que responde la gráfica. El subtítulo muestra el período y MXN, y los ejes tienen nombre («Día del período», «Importe (MXN)», «Saldo (MXN)»).
- Ingresos, egresos y saldo no se distinguen solo por el color. Los ingresos son barras sólidas verdes, los egresos barras rayadas rosas y el saldo una línea azul gruesa con puntos. La leyenda propia muestra también la textura.
- Los saldos negativos se marcan con un punto rojo más grande, una franja roja bajo cero y la etiqueta «Terminó en números rojos». En la comparación, la barra rayada roja lleva el rótulo «▼ En rojo» junto al nombre de la cuenta. No se usan gráficas de pastel.
- La comparación es de barras horizontales ordenadas por `accountId`, con etiquetas de dos decimales.
- Bajo cada gráfica aparece una **comprobación visible**: el último punto contra `accountBalance.closingBalance`, la suma de cierres contra `generalBalance.closingBalance`, o el inicio y el fin de la línea global contra `generalBalance`. La suma se hace con centavos en `BigInt`, nunca con float.
- No hay animaciones (`isAnimationActive={false}`) y la gráfica mide 420 px de alto, con fuente de 13 a 14 px para proyectarla en clase.

## Flujo de datos

```
Dashboard (React + Recharts)
  → POST /graphql con Authorization: Bearer <token>
    → Strawberry: accountFinancialSeries / companyFinancialSeries   (schema/finance_schema.py)
      → leer_actor: valida el JWT y obtiene la membresía y la empresa (services/auth.py)
      → series_service: valida el período y pide el balance de referencia (services/series_service.py)
        → balance_service: exige accounts.read y transactions.read; la cuenta debe ser de la empresa
        → series_repository: SUM por día UTC de transactionDate, solo movimientos activos
          → psycopg → PostgreSQL
```

| Pregunta del reporte | Dónde |
|---|---|
| Consulta que prepara los datos | `accountFinancialSeries` y `companyFinancialSeries` (`schema/finance_schema.py`) |
| Dónde se agrupan los movimientos | `repositories/series_repository.py`: `GROUP BY (transaction_date AT TIME ZONE 'UTC')::date` en PostgreSQL |
| Dónde se valida el período | `series_service.validar_periodo`: `fromDate ≤ toDate` (reutiliza `balance_service.limites_del_periodo`) y como máximo 366 días |
| Cómo se completan los días vacíos y el saldo | `series_service.construir_puntos`: un punto por día, 0.00 si no hubo movimientos; `balance = openingBalance + Σ net` con `Decimal` |
| Cómo se garantiza el cierre | `series_service._serie`: el saldo inicial sale de `accountBalance`/`generalBalance`; si el último punto no es igual a `closingBalance` se repite la lectura una vez y, si sigue sin coincidir, se devuelve un error |
| Cómo llegan los puntos a la gráfica | `dashboard/src/lib/series.ts` (consultas y `toChartPoints`) → `components/charts/*` |
| Parte de la herramienta | `FinancialSeriesChart.tsx` y `AccountComparisonChart.tsx` (solo dibujo, ejes, tooltip y leyenda) |

### Contrato

El contrato es el del PDF, sin cambios: `FinancialPoint`, `AccountFinancialSeries` y `CompanyFinancialSeries` (`models/series_types.py`). No se crearon tablas, otro backend ni endpoints REST. `accountBalance` y `generalBalance` siguen siendo la referencia.

### Acceso

- Sin token o con un token inválido, `leer_actor` rechaza la petición antes de leer datos.
- La empresa sale del token: las consultas de series no reciben `companyId`.
- Se exigen `accounts.read` y `transactions.read`, como en los balances. El rol CONSULTA puede ver las gráficas y sigue sin `transactions.write`.
- Una cuenta de otra empresa o inexistente recibe el mismo mensaje, «Cuenta no disponible», y no se llegan a agrupar sus movimientos.

## Ejecutar

El proyecto usa **PostgreSQL** (no MySQL) como única fuente de verdad, igual que en las actividades anteriores. Desde la raíz:

```powershell
Copy-Item .env.example .env        # sustituye contraseñas y JWT_SECRET por valores locales
docker compose up -d --build
python pruebas/unidad3_actividad4_datos.py
Set-Location dashboard
npm ci
npm run dev
```

Abre http://localhost:5173 e inicia sesión con `valeria.graficas@empresa.test` / `secreto123` (Administradora) o `pedro.graficas@empresa.test` / `secreto123` (Consulta). El período inicial es del 1 al 30 de noviembre de 2026. Para los datos de control, cambia las fechas al 26–30 de octubre y pulsa **Actualizar**.

## Verificar

```bash
# Backend, sin base de datos (G01, G02, G03, G04, G06, G09 y reglas de la serie)
python -m unittest pruebas.test_unidad3_actividad4_series pruebas.test_actividad7_balances -v

# Contra el API (G01–G10); deja el conjunto como estaba
python pruebas/unidad3_actividad4_evidencias.py

# Dashboard
cd dashboard && npm test -- --pool=threads && npm run lint && npm run build

# Capturas (requiere playwright + chromium y el dashboard en marcha)
python pruebas/evidencias_unidad3_actividad4.py
```

## Archivos de la entrega

| Archivo | Contenido |
|---|---|
| [`operaciones.graphql`](operaciones.graphql) y [`variables/`](variables) | Operaciones GraphQL y variables de prueba |
| [`datos_demo.md`](datos_demo.md) | Conjunto de control y de visualización, esperados y comandos |
| [`resultados_esperados.json`](resultados_esperados.json) | Esperados generados por el script de datos |
| [`evidencias.md`](evidencias.md) y [`evidencias/`](evidencias) | G01 a G10 con capturas y `resultados.json` |
| [`Evidencias Unidad III Actividad 4 - Graficas.pdf`](<Evidencias Unidad III Actividad 4 - Graficas.pdf>) | G01 a G10 en PDF: esperado, obtenido y captura de cada caso. Se regenera con `python docs/Unidad3Actividad4/generar_evidencias.py` |
| [`reporte_actividad_15_equipo.pdf`](reporte_actividad_15_equipo.pdf) | Reporte técnico (5 páginas). Fuente: [`reporte_actividad_15.md`](reporte_actividad_15.md); se regenera con `python docs/Unidad3Actividad4/generar_reporte.py` |
| [`guion_exposicion.md`](guion_exposicion.md) | Guion de 8 minutos para el miércoles |

[Repositorio](https://github.com/Joako601/GraphQL-with-access-control)

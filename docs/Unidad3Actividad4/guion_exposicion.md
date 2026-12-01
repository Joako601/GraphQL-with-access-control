# Guion de exposición (8 minutos + 2 de preguntas)

Antes de empezar: `docker compose up -d`, `python pruebas/unidad3_actividad4_datos.py --restaurar` y `npm run dev`. Abre el dashboard con Valeria y deja GraphiQL abierto en otra pestaña. Si la demo en vivo falla, usa las capturas de `evidencias/` como respaldo.

## 1 minuto · Arquitectura y estado

- Una sola aplicación: login → Resumen, Gráficas (Por cuenta y Empresa) y Administración.
- Flujo: Dashboard → GraphQL con Bearer → Strawberry → permisos y balances → psycopg → PostgreSQL. No hay otro backend, no hay tablas nuevas y no hay REST.
- Dos consultas nuevas, `accountFinancialSeries` y `companyFinancialSeries`, con el contrato del PDF. Recharts solo dibuja.

## 5 minutos · Demostración en vivo

1. **Datos de control (26–30 oct).** Cambia las fechas y pulsa Actualizar.
   - Banco: la línea termina en 1,800.00 y la comprobación de abajo dice «Coinciden» (G01).
   - Caja: termina en −200.00, con punto rojo, franja roja y etiqueta «Terminó en números rojos» (G02).
   - Ahorro: cinco días en 0.00 y aviso «Sin movimientos en el período» (G03).
2. **Comparación de cuentas.** Muestra la barra rayada de Caja con «En rojo» y que la suma de cierres es 1,600.00 = `generalBalance.closingBalance` (G06).
3. **Empresa.** Muestra la línea 4,500 → 3,300 → 2,300 → 1,600 → 1,600, igual que la tabla del PDF (G04).
4. **Cambio de período (1–30 nov).** Cambian las etiquetas, los indicadores (ingresos 88,450.45) y las gráficas (G05). Recorre la gráfica global con el tooltip: días vacíos (domingos), días con ingreso y egreso, y el cierre en 22,305.80.
5. **Por cuenta en noviembre.** Tarjeta termina en −20,413.20 y Ahorro no tiene movimientos hasta el 16.
6. **G10.** En GraphiQL registra un ingreso de 1,234.56 en Banco el 30 de noviembre. En el dashboard pulsa Actualizar: la barra del 30 de noviembre y el saldo cambian (16,980.10 → 18,214.66). Restaura con `--restaurar`.
7. **G07 y G08.** Inicia sesión con Pedro (Consulta): ve las gráficas y no tiene botones de escritura. Con un token alterado se vuelve al login sin datos.

## 2 minutos · Validación

- `python -m unittest pruebas.test_unidad3_actividad4_series -v`: G01, G04, G06 y G09 automatizados.
- `python pruebas/unidad3_actividad4_evidencias.py`: 10/10 casos contra el API.
- Problemas resueltos: la serie y el balance se leen en dos consultas, así que se comparan y, si no cuadran, se reintenta. La comprobación visible usa centavos en BigInt y no float. Los días vacíos se completan en el servicio, no en el cliente.

## Preguntas que todos deben poder responder

- **¿De dónde sale un punto?** De `SUM(amount)` por día UTC de `transactionDate` en PostgreSQL, filtrado por la empresa del token y por movimientos activos. El servicio agrega el `net` al saldo anterior.
- **¿Por qué el último saldo coincide con el balance?** La serie parte de `openingBalance` del mismo `accountBalance`/`generalBalance` y suma exactamente los movimientos del período. El servicio comprueba que el último punto sea igual a `closingBalance` antes de responder.
- **¿Qué pasa con un día sin movimientos?** Aparece una sola vez con ingresos y egresos en 0.00 y conserva el saldo del día anterior.
- **¿Cómo se impide leer otra empresa?** La empresa sale del JWT. La cuenta pedida debe pertenecer a esa empresa; si no, la respuesta es «Cuenta no disponible», sin nombre ni importes.

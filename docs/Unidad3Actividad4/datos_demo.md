# Datos de demostración · Unidad III, Actividad 4

Todos los datos son ficticios. El script [`pruebas/unidad3_actividad4_datos.py`](../../pruebas/unidad3_actividad4_datos.py) los registra mediante el API GraphQL (login, permisos e `idempotencyKey`), no con SQL directo. No usa valores aleatorios: cada movimiento está escrito en el archivo, por lo que cualquier equipo reconstruye los mismos datos. Los esperados de este documento se calculan con `Decimal` a partir de esas listas, sin usar el servicio de balances, y se guardan en [`resultados_esperados.json`](resultados_esperados.json).

## Empresa, usuarios y catálogo

| Elemento | Valor |
|---|---|
| Empresa | **Empresa Demo Gráficas** (ficticia) |
| Administradora | `valeria.graficas@empresa.test` · rol ADMINISTRADOR |
| Consulta | `pedro.graficas@empresa.test` · rol CONSULTA (G07) |
| Empresa ajena (G09) | **Empresa Ajena Gráficas** · `beto.ajena@empresa.test` · cuenta «Cuenta ajena» con un ingreso de 7,777.77 |
| Contraseña de laboratorio | `secreto123` |
| Moneda | MXN, importes con dos decimales |

| Cuenta | Tipo | Papel en la demo |
|---|---|---|
| Banco | DEBIT | Datos de control y movimientos de noviembre |
| Caja | CASH | Termina en rojo en el período de control (−200.00) y se recupera en noviembre |
| Ahorro | SAVINGS | Sin movimientos en el período de control y **sin movimientos del 1 al 15 de noviembre** (subperíodo vacío) |
| Tarjeta | CREDIT | Solo egresos: **termina en rojo en noviembre** (−20,413.20) |

| Concepto | Tipo | Movimientos en noviembre |
|---|---|---:|
| Venta de contado | Ingreso | 12 |
| Cobro de servicios | Ingreso | 8 |
| Intereses ganados | Ingreso | 3 |
| Compra de insumos | Egreso | 16 |
| Pago de nómina | Egreso | 3 |
| Pago de renta | Egreso | 2 |

Los seis conceptos se asignan a las cuatro cuentas (`assignConceptToAccount`).

## Conjunto 1: datos de control (26 al 30 de octubre de 2026)

Los mismos seis movimientos de la actividad de balances:

| Cuenta | Fecha | Tipo | Importe |
|---|---|---|---:|
| Banco | 25 oct | Ingreso anterior al período | 1,000.00 |
| Banco | 26 oct | Ingreso | 3,000.00 |
| Banco | 27 oct | Egreso | 1,200.00 |
| Banco | 28 oct | Egreso | 1,000.00 |
| Caja | 26 oct | Ingreso | 500.00 |
| Caja | 29 oct | Egreso | 700.00 |
| Ahorro, Tarjeta | — | Sin movimientos | 0.00 |

| Cuenta | Saldo inicial | Ingresos | Egresos | Saldo final | En rojo |
|---|---:|---:|---:|---:|:---:|
| Banco | 1,000.00 | 3,000.00 | 2,200.00 | 1,800.00 | No |
| Caja | 0.00 | 500.00 | 700.00 | **−200.00** | **Sí** |
| Ahorro | 0.00 | 0.00 | 0.00 | 0.00 | No |
| Tarjeta | 0.00 | 0.00 | 0.00 | 0.00 | No |
| **General** | **1,000.00** | **3,500.00** | **2,900.00** | **1,600.00** | No · `accountsInRed = 1` |

Serie global esperada (`companyFinancialSeries`):

| Fecha | Ingresos | Egresos | Net | Saldo acumulado |
|---|---:|---:|---:|---:|
| 26 oct | 3,500.00 | 0.00 | 3,500.00 | 4,500.00 |
| 27 oct | 0.00 | 1,200.00 | −1,200.00 | 3,300.00 |
| 28 oct | 0.00 | 1,000.00 | −1,000.00 | 2,300.00 |
| 29 oct | 0.00 | 700.00 | −700.00 | 1,600.00 |
| 30 oct | 0.00 | 0.00 | 0.00 | 1,600.00 |

## Conjunto 2: datos de visualización (1 al 30 de noviembre de 2026)

| Requisito del PDF | Mínimo | Conjunto |
|---|---:|---:|
| Período principal | 30 días | 1 al 30 de noviembre (30 días) |
| Cuentas activas | 4 | 4 |
| Conceptos distintos | 3 + 3 | 3 de ingreso + 3 de egreso |
| Movimientos activos dentro del período | 40 | **44** |
| Días distintos con movimientos | 20 | **25** |
| Movimientos anteriores al período | 5 | **6** (los de control, 25 al 29 de octubre) |
| Movimiento inactivo | 1 | **1** |

Condiciones de la distribución:

- **Días con ingresos y egresos:** 13 (2, 3, 5, 6, 11, 13, 17, 20, 23, 24, 26, 27 y 30 de noviembre).
- **Días sin movimientos:** 5 (domingos 1, 8, 15, 22 y 29 de noviembre).
- **Cuenta que termina en rojo:** Tarjeta, −20,413.20.
- **Saldo general final positivo:** 22,305.80.
- **Cuenta sin movimientos durante un subperíodo:** Ahorro, del 1 al 15 de noviembre (su primer movimiento es el 16).
- **Importes de distintos tamaños:** de 42.35 a 15,000.00.
- **Movimientos en todas las cuentas:** Banco 15, Caja 17, Tarjeta 8, Ahorro 4.
- **Movimiento inactivo:** Banco, 10 de noviembre, egreso «Pago de renta» de 8,000.00 («Renta duplicada (anulada)»). Se registra y luego se anula con `deleteTransaction` (`is_active = FALSE`). No aparece en ninguna serie: el 10 de noviembre la serie global solo tiene 1,420.00 de ingresos y 0.00 de egresos.

Resultados esperados por cuenta:

| Cuenta | Saldo inicial | Ingresos | Egresos | Saldo final | En rojo | Movimientos |
|---|---:|---:|---:|---:|:---:|---:|
| Banco | 1,800.00 | 57,285.50 | 42,105.40 | 16,980.10 | No | 15 |
| Caja | −200.00 | 26,075.50 | 3,726.05 | 22,149.45 | No | 17 |
| Ahorro | 0.00 | 5,089.45 | 1,500.00 | 3,589.45 | No | 4 |
| Tarjeta | 0.00 | 0.00 | 20,413.20 | **−20,413.20** | **Sí** | 8 |
| **General** | **1,600.00** | **88,450.45** | **67,744.65** | **22,305.80** | No · `accountsInRed = 1` | 44 |

Profit general: 20,705.80. Suma de saldos finales: 16,980.10 + 22,149.45 + 3,589.45 − 20,413.20 = 22,305.80 = `generalBalance.closingBalance`.

Serie global diaria esperada:

| Fecha | Ingresos | Egresos | Net | Saldo acumulado |
|---|---:|---:|---:|---:|
| 1 nov | 0.00 | 0.00 | 0.00 | 1,600.00 |
| 2 nov | 14,350.50 | 8,000.00 | 6,350.50 | 7,950.50 |
| 3 nov | 2,340.00 | 3,420.75 | −1,080.75 | 6,869.75 |
| 4 nov | 0.00 | 1,275.40 | −1,275.40 | 5,594.35 |
| 5 nov | 980.00 | 450.25 | 529.75 | 6,124.10 |
| 6 nov | 6,800.00 | 1,890.00 | 4,910.00 | 11,034.10 |
| 7 nov | 3,150.00 | 0.00 | 3,150.00 | 14,184.10 |
| 8 nov | 0.00 | 0.00 | 0.00 | 14,184.10 |
| 9 nov | 0.00 | 10,360.30 | −10,360.30 | 3,823.80 |
| 10 nov | 1,420.00 | 0.00 | 1,420.00 | 5,243.80 |
| 11 nov | 4,250.00 | 615.80 | 3,634.20 | 8,878.00 |
| 12 nov | 0.00 | 5,230.00 | −5,230.00 | 3,648.00 |
| 13 nov | 2,780.00 | 2,150.00 | 630.00 | 4,278.00 |
| 14 nov | 1,960.00 | 0.00 | 1,960.00 | 6,238.00 |
| 15 nov | 0.00 | 0.00 | 0.00 | 6,238.00 |
| 16 nov | 20,000.00 | 0.00 | 20,000.00 | 26,238.00 |
| 17 nov | 1,230.00 | 2,675.90 | −1,445.90 | 24,792.10 |
| 18 nov | 0.00 | 3,800.00 | −3,800.00 | 20,992.10 |
| 19 nov | 2,602.35 | 0.00 | 2,602.35 | 23,594.45 |
| 20 nov | 7,300.00 | 1,145.60 | 6,154.40 | 29,748.85 |
| 21 nov | 3,890.00 | 0.00 | 3,890.00 | 33,638.85 |
| 22 nov | 0.00 | 0.00 | 0.00 | 33,638.85 |
| 23 nov | 2,200.00 | 9,600.00 | −7,400.00 | 26,238.85 |
| 24 nov | 1,675.00 | 980.45 | 694.55 | 26,933.40 |
| 25 nov | 0.00 | 1,500.00 | −1,500.00 | 25,433.40 |
| 26 nov | 85.50 | 540.00 | −454.50 | 24,978.90 |
| 27 nov | 9,150.00 | 4,310.20 | 4,839.80 | 29,818.70 |
| 28 nov | 2,240.00 | 0.00 | 2,240.00 | 32,058.70 |
| 29 nov | 0.00 | 0.00 | 0.00 | 32,058.70 |
| 30 nov | 47.10 | 9,800.00 | −9,752.90 | 22,305.80 |

## Comandos

Desde la raíz del proyecto, con `docker compose up -d --build` en marcha (PowerShell o bash):

```bash
# Cargar el conjunto (idempotente: si la empresa ya existe no duplica nada) y verificar contra el API
python pruebas/unidad3_actividad4_datos.py

# Restaurar: anula con deleteTransaction los movimientos activos que no forman parte del conjunto
# (por ejemplo, los registrados durante G10 en la demo) y vuelve a verificar
python pruebas/unidad3_actividad4_datos.py --restaurar

# Solo verificar que el API devuelve los esperados (generalBalance y companyFinancialSeries, ambos períodos)
python pruebas/unidad3_actividad4_datos.py --verificar

# Volver a imprimir las tablas de este documento desde las listas del script
python pruebas/unidad3_actividad4_datos.py --resumen
```

Restauración completa (borra **toda** la base del laboratorio, no solo la demo):

```bash
docker compose down -v
docker compose up -d --build
python pruebas/unidad3_actividad4_datos.py
```

Si el API no está en `http://127.0.0.1:8004/graphql`, define `API_URL` antes de ejecutar los scripts.

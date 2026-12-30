# Documentación

- [Arquitectura](arquitectura.md): capas, datos, permisos e idempotencia.
- [Dashboard](../dashboard/README.md): comandos y estructura del cliente.

## Decisiones

- [ADR 0001](adr/0001-permisos-leidos-en-cada-peticion.md): los permisos se leen de la base en cada petición.
- [ADR 0002](adr/0002-idempotencia-en-la-misma-transaccion.md): la llave de idempotencia se guarda con el movimiento.

## Entregas por actividad

Son los documentos entregados en clase y se conservan como estaban. En ellos el proyecto se llama Sistema
General de Ingresos.

| Actividad | Documento |
|---|---|
| Unidad II · Actividad 3 · Roles y permisos | [Evidencias en PDF](<Evidencias Unidad II Actividad 3 - Roles y permisos.pdf>) y [capturas](evidencias_roles/capturas) |
| Unidad II · Actividad 4 · Configuración de permisos | [Evidencias](evidencias_actividad4) |
| Unidad II · Actividad 5 | [Actividad5](Actividad5/README.md) |
| Unidad II · Actividad 6 · Control de acceso con JWT | [Actividad6](Actividad6/README.md) |
| Unidad II · Actividad 7 · Balances | [Actividad7](Actividad7/README.md) y [evidencias en PDF](<../Evidencias Unidad II Actividad 7 - Balances.pdf>) |
| Unidad III · Actividad 1 · Dashboard financiero | [Unidad3Actividad1](Unidad3Actividad1/README.md) |
| Unidad III · Actividad 2 · Administración e idempotencia | [Unidad3Actividad2](Unidad3Actividad2/README.md) |
| Unidad III · Actividad 3 · Matriz de roles y permisos | [Unidad3Actividad3](Unidad3Actividad3/README.md) |
| Unidad III · Actividad 4 · Gráficas financieras | [Unidad3Actividad4](Unidad3Actividad4/README.md) |
| Presentación final | [Diapositivas en PDF](../Presentacion/Presentacion-Actividad15.pdf) y [guion](../Presentacion/guion-exposicion.md) |

### Diferencias con el código actual

- Desde la actividad 2 de la Unidad III, `createTransaction` exige `idempotencyKey`. Los ejemplos de las
  actividades 5 y 7 de la Unidad II son anteriores y no la envían.
- La actividad 6 dice que los catálogos de roles y permisos son públicos. Hoy piden token.
- La actividad 1 de la Unidad III describe `company` como consulta pública y dice que no existe `me`. Hoy
  `company` pide token y `me` existe.

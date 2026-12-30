# ADR 0002: La llave de idempotencia se guarda con el movimiento

- **Estado:** aceptada
- **Fecha:** 2026-11-18

## Contexto

Si se pierde la respuesta de `createTransaction`, el cliente no sabe si el movimiento se guardó. Al reintentar
podría registrar el mismo dinero dos veces.

## Opciones

1. Guardar las llaves en Redis.
2. Guardarlas en PostgreSQL, en la misma transacción que el movimiento.

## Decisión

La opción 2. El cliente envía una `idempotencyKey` obligatoria. La tabla `idempotency_keys` tiene un índice
único por empresa, operación y llave, y guarda un SHA-256 de los datos enviados.

## Consecuencias

- El movimiento y su llave se confirman juntos o no se guarda ninguno.
- Si llegan dos envíos iguales a la vez, el índice único rechaza el segundo y la API responde con el
  movimiento del primero.
- Usar la misma llave con otros datos produce un error.
- La llave obligatoria rompió los ejemplos anteriores que no la enviaban.
- Las llaves no caducan, así que la tabla crece con cada movimiento.
- Solo protege `createTransaction`. Las demás mutaciones no usan llave.

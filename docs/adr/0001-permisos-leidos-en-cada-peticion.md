# ADR 0001: Los permisos se leen en cada petición

- **Estado:** aceptada
- **Fecha:** 2026-10-19, la del cambio que agregó el JWT

## Contexto

El token dura 30 minutos en la configuración de ejemplo. En ese tiempo, un administrador puede cambiar el rol
de una persona, los permisos de un rol o desactivar una membresía.

## Opciones

1. Guardar el rol y los permisos dentro del token.
2. Guardar solo la membresía y la empresa, y leer lo demás de la base.

## Decisión

La opción 2. El token lleva `companyUserId`, `companyId` y la fecha de vencimiento. `leer_actor` y
`exigir_permiso` consultan la base en cada operación.

## Consecuencias

- Un cambio de rol o una baja se aplican en la siguiente petición, aunque el token siga vigente. Lo comprueba
  el caso 7 de `pruebas/actividad6.py`.
- El token no revela los permisos de la persona.
- Cada operación protegida hace varias consultas más a la base, y no hay caché.
- Sin la base de datos, la API no puede autorizar ninguna operación.

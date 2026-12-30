# Arquitectura

## Capas

| Carpeta | Responsabilidad |
|---|---|
| `schema/` | Consultas y mutaciones de GraphQL. Obtiene a la persona del token y llama al servicio |
| `services/` | Reglas de negocio, validaciones y revisión de permisos |
| `repositories/` | SQL con psycopg, sin ORM |
| `models/` | Tipos de entrada y salida de GraphQL |
| `database/` | Conexión y carga inicial de roles y permisos |
| `dashboard/` | Cliente de React, descrito en [su README](../dashboard/README.md) |

## Datos

```mermaid
erDiagram
    companies ||--o{ company_users : tiene
    users ||--o{ company_users : pertenece
    company_users ||--o{ company_user_roles : recibe
    roles ||--o{ company_user_roles : asigna
    roles ||--o{ role_permissions : agrupa
    permissions ||--o{ role_permissions : incluye
    companies ||--o{ accounts : registra
    companies ||--o{ concepts : registra
    accounts ||--o{ account_concepts : permite
    concepts ||--o{ account_concepts : permite
    accounts ||--o{ transactions : contiene
    transactions ||--o{ idempotency_keys : identifica
```

La base de datos también aplica reglas:

- Una empresa tiene un solo administrador principal.
- Una persona tiene un solo rol activo por empresa.
- La cuenta y el concepto de un movimiento son de la misma empresa y están relacionados entre sí.
- El importe es `NUMERIC(14, 2)` y mayor que cero.

Las bajas son lógicas: la fila queda con `is_active` en falso y conserva su historial.

La primera vez, Docker ejecuta los cuatro archivos `database*.sql`. Al arrancar, la API crea las tablas de
roles e idempotencia si faltan y carga los roles y permisos iniciales, sin reemplazar los que ya existan.

## Acceso

1. `login` comprueba la contraseña con bcrypt y firma un JWT con la membresía y la empresa. Dura
   `JWT_EXPIRE_MINUTES`, 30 minutos en el ejemplo.
2. `leer_actor` valida la firma y busca la membresía en la base. La rechaza si está inactiva.
3. `exigir_permiso` comprueba la empresa, el usuario, el rol y el permiso.

Los permisos no viajan en el token. La razón está en el
[ADR 0001](adr/0001-permisos-leidos-en-cada-peticion.md).

### Operaciones sin token

`login`, `createCompany` y `createCompanyAdmin`, que forman el registro. `createCompanyAdmin` solo funciona si
la empresa todavía no tiene administrador principal.

Editar o desactivar una empresa no depende de la matriz: solo puede hacerlo su administrador principal.

### Permisos iniciales

| Permiso | Administrador | Contador | Capturista | Consulta |
|---|---|---|---|---|
| `company.users.read` | Sí | Sí | No | Sí |
| `company.users.write` | Sí | No | No | No |
| `accounts.read` | Sí | Sí | Sí | Sí |
| `accounts.write` | Sí | Sí | No | No |
| `concepts.read` | Sí | Sí | Sí | Sí |
| `concepts.write` | Sí | Sí | No | No |
| `transactions.read` | Sí | Sí | Sí | Sí |
| `transactions.write` | Sí | Sí | Sí | No |
| `roles.read` | Sí | Sí | No | No |
| `roles.write` | Sí | No | No | No |

Salen de `database/seed_roles.py` y se cambian desde el dashboard. La matriz es compartida: un cambio afecta a
todas las empresas.

## Registro de un movimiento

```mermaid
sequenceDiagram
    participant C as Cliente
    participant A as API
    participant B as PostgreSQL
    C->>A: createTransaction con idempotencyKey
    A->>A: revisa transactions.write
    A->>B: busca la llave
    alt La llave ya existe con los mismos datos
        B-->>A: movimiento guardado
        A-->>C: el mismo movimiento
    else La llave es nueva
        A->>A: valida cuenta, concepto y tipo
        A->>B: guarda movimiento y llave juntos
        A-->>C: movimiento nuevo
    end
```

Si la llave ya se usó con otros datos, la API responde con un error. El
[ADR 0002](adr/0002-idempotencia-en-la-misma-transaccion.md) explica el diseño.

## Balances y gráficas

- PostgreSQL suma los movimientos activos. No se guarda ningún saldo.
- El período incluye completos el primer y el último día, en UTC. Las series admiten hasta 366 días.
- Los importes viajan como texto con dos decimales para no perder exactitud.
- Una cuenta ajena y una inexistente reciben la misma respuesta: `Cuenta no disponible`.

# Sistema General de Ingresos · GraphQL con control de acceso

API GraphQL (FastAPI + Strawberry) con PostgreSQL y un dashboard React (Vite) en la misma aplicación. El proyecto incluye empresas, usuarios con JWT, roles y permisos, cuentas, conceptos, movimientos con idempotencia, balances por período, dashboard financiero y administrativo, y gráficas financieras.

| Pieza | Tecnología | Ubicación |
|---|---|---|
| Base de datos (única fuente de verdad) | PostgreSQL 16 | `database*.sql`, contenedor `postgres` |
| API | FastAPI + Strawberry GraphQL + psycopg | `main.py`, `schema/`, `services/`, `repositories/`, `models/` |
| Dashboard | React 19 + Vite + Tailwind + Recharts | `dashboard/` |
| Pruebas y scripts de datos | unittest, scripts GraphQL, Playwright | `pruebas/` |
| Documentación por actividad | Markdown, capturas | `docs/` |

## Levantar el proyecto

Requisitos: Docker con Compose, Python 3.11 o superior (para los scripts de `pruebas/`) y Node.js 20 o superior.

```powershell
# 1. Configuración local: sustituye las contraseñas y JWT_SECRET de ejemplo
Copy-Item .env.example .env

# 2. PostgreSQL + API (GraphiQL en http://localhost:8004/graphql, pgAdmin en http://localhost:5054)
docker compose up -d --build

# 3. Datos de demostración de las gráficas (Unidad III, Actividad 4)
python pruebas/unidad3_actividad4_datos.py

# 4. Dashboard (http://localhost:5173)
Set-Location dashboard
npm ci
npm run dev
```

La primera vez, los scripts `database.sql`, `database_finanzas.sql`, `database_roles.sql` y `database_idempotencia.sql` crean las tablas. Al arrancar, el API siembra la matriz inicial de roles y permisos. Para empezar con una base vacía, ejecuta `docker compose down -v` y repite el paso 2.

Si el API corre en otro puerto, define `VITE_API_URL` en `dashboard/.env` (ver `dashboard/.env.example`) y `API_URL` para los scripts de `pruebas/`.

Usuarios de la demo de gráficas (contraseña `secreto123`):

- `valeria.graficas@empresa.test`: Administradora.
- `pedro.graficas@empresa.test`: Consulta (solo lectura).

## Pruebas

```bash
python -m unittest pruebas.test_unidad3_actividad4_series pruebas.test_actividad7_balances -v
python pruebas/unidad3_actividad4_evidencias.py      # G01–G10 contra el API en marcha
cd dashboard && npm test -- --pool=threads && npm run lint && npm run build
```

## Documentación por actividad

| Actividad | Documento |
|---|---|
| Unidad III · Actividad 4 · Gráficas financieras | [docs/Unidad3Actividad4](docs/Unidad3Actividad4/README.md) |
| Unidad III · Actividad 3 · Matriz de roles y permisos | [docs/Unidad3Actividad3](docs/Unidad3Actividad3/README.md) |
| Unidad III · Actividad 2 · Dashboard administrativo e idempotencia | [docs/Unidad3Actividad2](docs/Unidad3Actividad2/README.md) |
| Unidad III · Actividad 1 · Dashboard financiero | [docs/Unidad3Actividad1](docs/Unidad3Actividad1/README.md) |
| Unidad II · Actividad 7 · Balances | [docs/Actividad7](docs/Actividad7/README.md) |
| Unidad II · Actividades 5 y 6 | [docs/Actividad5](docs/Actividad5/README.md), [docs/Actividad6](docs/Actividad6/README.md) |

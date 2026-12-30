<p align="center">
  <img src="docs/assets/banner.svg" alt="FinMetrics: finanzas con acceso por roles, en GraphQL y React. Una pared de cajas de seguridad cerradas; solo está abierta la del contador, con su llave puesta y dinero dentro." width="100%">
</p>

# FinMetrics

![Python 3.11](https://img.shields.io/badge/Python-3.11-lightgrey)
![React 19](https://img.shields.io/badge/React-19-lightgrey)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-lightgrey)
[![Todos los derechos reservados](https://img.shields.io/badge/licencia-todos%20los%20derechos%20reservados-lightgrey)](LICENSE)

FinMetrics es una aplicación web que registra los ingresos y egresos de una empresa, para equipos donde no
todos deben ver ni cambiar lo mismo.

Cada persona entra con un rol, y la API de GraphQL revisa sus permisos antes de leer o guardar. En la
documentación de las actividades aparece con su nombre original, Sistema General de Ingresos.

## Estado

Proyecto escolar hecho en equipo, sin versiones publicadas. Funciona en local con Docker.

## Capturas

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/capturas-oscuro.png">
    <img src="docs/assets/capturas-claro.png" alt="Dos ventanas de FinMetrics. La primera muestra el saldo, los ingresos y los egresos de una empresa con su gráfica de flujo de caja. La segunda, la matriz con los permisos de cada rol." width="100%">
  </picture>
</p>

## Qué hace

- **Separa por rol.** Cuatro roles y diez permisos deciden qué puede hacer cada persona. La matriz se edita
  desde el dashboard.
- **Separa por empresa.** La empresa sale del token firmado: nadie consulta las cuentas de otra.
- **No duplica movimientos.** Si se repite el envío con la misma llave, la API devuelve el movimiento ya
  guardado.
- **Calcula balances.** Muestra el saldo inicial, los ingresos, los egresos y el saldo final de cada cuenta en
  el período elegido, y marca las que quedan en números rojos.
- **Grafica por día.** Dibuja los movimientos y el saldo acumulado por cuenta o de toda la empresa.

## Inicio rápido

Necesitas Docker con Compose, Python 3.11 o superior y Node.js 22.12 o 24.

```bash
git clone https://github.com/Joako601/GraphQL-with-access-control.git
cd GraphQL-with-access-control
cp .env.example .env    # En PowerShell: Copy-Item .env.example .env
```

Cambia en `.env` las contraseñas y `JWT_SECRET`. Después, levanta la API, carga los datos de ejemplo e inicia
el dashboard:

```bash
docker compose up -d --build
python pruebas/unidad3_actividad4_datos.py    # En Linux y macOS puede ser python3
cd dashboard
npm ci
npm run dev
```

Abre <http://localhost:5173> y entra con la contraseña `secreto123`:

| Correo | Rol | Qué comprobar |
|---|---|---|
| `valeria.graficas@empresa.test` | Administrador | Puede crear cuentas y editar la matriz de permisos |
| `pedro.graficas@empresa.test` | Consulta | Ve las gráficas, pero no los botones para crear |

GraphiQL queda en <http://localhost:8004/graphql> y pgAdmin en <http://localhost:5054>. Para borrar la base y
empezar de nuevo, ejecuta `docker compose down -v`.

## Arquitectura

Una API de FastAPI y Strawberry, organizada por capas, con PostgreSQL y un dashboard de React.

```mermaid
flowchart LR
    dashboard["Dashboard<br/>React"]
    schema["schema/<br/>GraphQL"]
    auth["auth<br/>valida el token"]
    services["services/<br/>reglas"]
    permisos["permission_service<br/>revisa el permiso"]
    repos["repositories/<br/>SQL"]
    db[("PostgreSQL")]

    dashboard -->|Bearer JWT| schema
    schema --> auth
    schema --> services
    services --> permisos
    services --> repos
    permisos --> repos
    auth --> repos
    repos --> db
```

| Rol | Qué puede hacer al inicio |
|---|---|
| Administrador | Todo, incluidos los usuarios y los roles |
| Contador | Crear cuentas y conceptos, registrar movimientos y ver usuarios |
| Capturista | Registrar movimientos y ver cuentas y conceptos |
| Consulta | Solo ver |

El detalle está en [Arquitectura](docs/arquitectura.md).

## Limitaciones conocidas

- La matriz de permisos es una sola para todas las empresas: el administrador de una puede cambiar lo que
  hacen los roles en las demás.
- Crear una empresa y su primer administrador no pide token, así que cualquiera con acceso a la API puede
  registrarse.
- La API no limita los intentos de inicio de sesión.
- La moneda es siempre MXN y los días se cortan en UTC.
- No hay integración continua: las pruebas se ejecutan a mano.

## Pruebas

```bash
# Reglas del backend, sin base de datos (desde la raíz)
python -m venv .venv
source .venv/bin/activate    # En PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m unittest pruebas.test_unidad3_actividad4_series pruebas.test_actividad7_balances pruebas.test_unidad3_idempotencia

# Diez casos contra la API en marcha, con los datos de ejemplo cargados
python pruebas/unidad3_actividad4_evidencias.py

# Dashboard
cd dashboard && npm test -- --pool=threads && npm run lint && npm run build
```

`pruebas.test_unidad3_cors` necesita además `pip install httpx2`.

## Documentación

- [Arquitectura](docs/arquitectura.md): capas, datos, permisos e idempotencia.
- [Decisiones](docs/README.md#decisiones): por qué se leen los permisos en cada petición y cómo se evitan duplicados.
- [Entregas por actividad](docs/README.md#entregas-por-actividad): evidencias, reportes y presentación.
- [Dashboard](dashboard/README.md): comandos y estructura del cliente.

## Autores

- **Joaquin Uriona**, Backend Developer Jr. [GitHub](https://github.com/Joako601) · [LinkedIn](https://www.linkedin.com/in/joaquin-uriona-3b47133ab/)
- **Mateo Martin**. [GitHub](https://github.com/mateomartin21)
- **Ariff Medina**. [GitHub](https://github.com/ariff-adivor)
- **Jesús Fernando Castro Hernández**. [GitHub](https://github.com/Fernando-Castro-Hernandez)

## Licencia

[Todos los derechos reservados](LICENSE). Puedes leer el código, pero no copiarlo ni reutilizarlo sin permiso
escrito de sus autores. Los componentes de terceros conservan sus propias licencias.

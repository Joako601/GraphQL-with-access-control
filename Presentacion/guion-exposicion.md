# Guion de exposición · Sistema General de Ingresos (FinMetrics) · Actividad 15

**Miércoles 2 de diciembre de 2026 · 8 min de exposición + 2 min de preguntas**
Estructura del recurso: arquitectura y estado (1 min), demostración en vivo (5 min) y validación (2 min).

| Bloque | Tiempo | Expositor | Tema |
|---|---|---|---|
| 1 | 0:00 – 1:00 | Ariff | Qué hace el sistema y cómo está armado |
| 2 | 1:00 – 3:15 | Fernando | Sesión, período y gráficas por cuenta |
| 3 | 3:15 – 5:00 | Joaquín | Cálculo de la serie, comparación de cuentas y vista Empresa |
| 4 | 5:00 – 6:00 | Mateo | Control de acceso |
| 5 | 6:00 – 8:00 | Mateo y Ariff | Validación, problemas, pendientes y cierre |

Mateo opera la computadora toda la exposición. Quien habla le pide en voz alta lo que necesita («Mateo, abre Caja»).

## Qué cambió respecto al guion recibido

El guion recibido no coincide con el proyecto del repositorio (`Joako601/GraphQL-with-access-control`, rama `main`). Esta versión usa lo que el sistema realmente muestra:

| En el guion recibido | En el proyecto | Fuente |
|---|---|---|
| Base de datos MySQL | **PostgreSQL 16** | `docker-compose.yml` |
| «`master` solo tiene `generalBalance` y `accountBalance`» | Las gráficas y las consultas `accountFinancialSeries` / `companyFinancialSeries` **ya están en `main`** | historial de `main` |
| Banco cierra en 800 · Ahorro en 1,000 · serie 3,200 → 2,700 → 2,900 → 2,200 → 1,600 | Banco cierra en **1,800** · Caja en **−200** · Ahorro y Tarjeta en **0** · serie **4,500 → 3,300 → 2,300 → 1,600 → 1,600** | `docs/Unidad3Actividad4/datos_demo.md` |
| Tres cuentas | **Cuatro**: Banco, Caja, Ahorro y Tarjeta | `datos_demo.md` |
| Usuario `sinpermiso@demo.mx` | No existe. El caso documentado (G07) es **Pedro, rol Consulta**: lee pero no registra | `evidencias.md` |
| Token en `dashboard.token` | La sesión vive en **Session Storage → `dashboard.session`** | `dashboard/src/lib/session.ts` |
| `pytest` y `docs/evidencias.md` | **`unittest`** (13 pruebas) y **`docs/Unidad3Actividad4/evidencias.md`** | `README.md` |
| Caja sin movimientos el 26 y el 29 | Caja **sí** se mueve el 26 (+500) y el 29 (−700); los días sin movimiento son el **27, 28 y 30** | `datos_demo.md` |

## Cifras de referencia

Período de control: 26 al 30 de octubre de 2026 (los mismos seis movimientos de la actividad de balances).

| Día | Ingresos | Egresos | Neto | Saldo de la empresa |
|---|---:|---:|---:|---:|
| Saldo inicial | | | | 1,000.00 |
| 26 oct | 3,500.00 | 0.00 | 3,500.00 | 4,500.00 |
| 27 oct | 0.00 | 1,200.00 | −1,200.00 | 3,300.00 |
| 28 oct | 0.00 | 1,000.00 | −1,000.00 | 2,300.00 |
| 29 oct | 0.00 | 700.00 | −700.00 | 1,600.00 |
| 30 oct | 0.00 | 0.00 | 0.00 | **1,600.00** |

Cierres por cuenta: Banco **1,800.00** · Caja **−200.00** · Ahorro **0.00** · Tarjeta **0.00**. Suma: **1,600.00**.

Noviembre (datos de visualización): 44 movimientos en 25 días, ingresos 88,450.45, egresos 67,744.65, cierre **22,305.80**. Tarjeta termina en −20,413.20.

---

## Bloque 1 · Qué hace el sistema y cómo está armado · Ariff (0:00 – 1:00)

*Pantalla: presentación, diapositivas 1 a 4. Un clic revela cada parte.*

> «Buenos días. Les presentamos el Sistema General de Ingresos, al que llamamos FinMetrics. Lo construimos durante los tres parciales para llevar las finanzas de una empresa.
>
> Todo parte de los movimientos. Cada movimiento es un ingreso o un egreso, con importe, cuenta, concepto y fecha. Con ellos calculamos los balances: con cuánto empezó cada cuenta, cuánto entró, cuánto salió y con cuánto terminó.
>
> El sistema tiene tres capas. El dashboard, hecho en React, solo presenta la información. El API GraphQL, en Python, autentica al usuario, revisa sus permisos y hace todas las cuentas. PostgreSQL guarda los movimientos y es la única fuente de verdad. No guardamos saldos calculados de antemano: cada cifra se calcula cuando alguien la consulta.
>
> En esta actividad agregamos las gráficas. Una tabla dice cuánto dinero queda al final; la gráfica muestra cómo se llegó ahí. Yo diseñé las vistas y definí qué pregunta responde cada gráfica. Fernando, adelante.»

---

## Bloque 2 · Sesión, período y gráficas por cuenta · Fernando (1:00 – 3:15)

**1. Sesión y período (35 s).** *Mateo cambia al dashboard. Señalar el encabezado.*
> «Al iniciar sesión, el servidor entrega un token firmado con el usuario y su empresa. El dashboard lo manda en cada consulta, así que nadie elige su empresa: la define el token.
>
> Arriba están la empresa, la moneda y el período. Hay un solo selector de fechas y alimenta las tarjetas, las tablas y las gráficas. Todo lo que ven corresponde siempre al mismo período.»

**2. Banco (45 s).** *Gráficas → Por cuenta → Banco, 26–30 oct → Actualizar.*
> «Esta gráfica responde cómo se movió la cuenta. Las barras verdes son los ingresos de cada día, las rayadas son los egresos y la línea es el saldo acumulado.
>
> Banco empieza en 1,000. El 26 cobra servicios por 3,000 y sube a 4,000. El 27 paga la renta, 1,200, y baja a 2,800. El 28 compra insumos por 1,000 y llega a 1,800. Ese último punto, 1,800.00, es el mismo cierre que da el balance de la cuenta, y la aplicación lo comprueba abajo con la palabra “Coinciden”.»

*Pasar el mouse sobre un punto: el tooltip muestra el importe en MXN con dos decimales.*

**3. Caja y los días sin movimientos (45 s).** *Seleccionar Caja.*
> «Caja termina en −200.00 y la gráfica lo marca en rojo, con la etiqueta “Terminó en números rojos”. La empresa completa sigue en positivo; cada cuenta se evalúa por separado.
>
> El 27, el 28 y el 30 Caja no tuvo movimientos. Esos días no desaparecen: salen en cero y la línea queda horizontal, porque el saldo no cambió. Y si una cuenta no se movió en todo el período, como Ahorro, la vista lo avisa en lugar de mostrar una gráfica vacía.»

*Opcional, si sobra tiempo: seleccionar Ahorro y mostrar el aviso «Sin movimientos en el período».*

**4. Cierre del bloque (10 s).**
> «Mi parte fue el frontend: la sesión, el selector de período y de cuenta, y los estados de carga, error y vacío. Joaquín les explica de dónde salen estos puntos.»

---

## Bloque 3 · Cálculo de la serie y vista Empresa · Joaquín (3:15 – 5:00)

**1. De dónde sale un punto (30 s).**
> «Ningún punto se calcula en el navegador. El dashboard pide la serie del período y el servidor hace el trabajo: toma los movimientos activos de la empresa del token, PostgreSQL los agrupa por día y, desde el saldo inicial, el servicio suma lo que entró y resta lo que salió cada día. Usamos decimales exactos, no punto flotante, para no perder centavos. La librería de gráficas solo dibuja lo que recibe.»

**2. Comparación de cuentas (30 s).** *Bajar a la gráfica de comparación.*
> «Aquí comparamos el saldo inicial y el final de cada cuenta. Usamos barras y no un pastel, porque un saldo puede ser negativo y una rebanada negativa no significa nada. Si sumamos los cierres, 1,800 menos 200 más cero más cero, da 1,600.00, que es el cierre general.»

**3. Vista Empresa (30 s).** *Gráficas → Empresa.*
> «Esta vista junta todas las cuentas. La línea empieza en 1,000.00, sube a 4,500 el 26 y termina en 1,600.00, igual que la tarjeta de saldo final. Coinciden porque la serie y el balance aplican la misma regla a los mismos movimientos, y el servidor lo verifica antes de responder.»

**4. Otro período y un movimiento nuevo (15 s).** *Cambiar a 1–30 nov → Actualizar. En GraphiQL, registrar un ingreso de 1,234.56 en Banco el 30 nov → en el dashboard, Actualizar.*
> «Con noviembre se hace una consulta nueva y cambian juntas las etiquetas, las tarjetas y las gráficas: 44 movimientos y un cierre de 22,305.80. Si registro un ingreso de 1,234.56 en Banco, al actualizar crece la barra del 30 y Banco pasa de 16,980.10 a 18,214.66.
>
> Mi parte fue el backend: el modelo de datos, el cálculo de balances y las consultas de las series.»

---

## Bloque 4 · Control de acceso · Mateo (5:00 – 6:00)

> «La seguridad se decide en el servidor, no en la pantalla. Cada consulta financiera revisa que el token sea válido, que el rol tenga permiso de leer cuentas y movimientos, y que la cuenta pertenezca a su empresa.»

**1. Rol Consulta (20 s).** *Cerrar sesión y entrar con `pedro.graficas@empresa.test`.*
> «Pedro tiene el rol Consulta. Ve las gráficas, pero no tiene botón para registrar movimientos. Y si lo intenta directo en el API, el servidor contesta: “Permiso denegado: el rol CONSULTA no tiene el permiso transactions.write”. Esconder el botón ayuda, pero quien decide es el servidor.»

*Alternativa opcional para mostrar la pantalla «Acceso denegado»: en Roles y permisos, quitar `transactions.read` al rol Consulta antes de entrar con Pedro. Hay que volver a asignarlo al terminar.*

**2. Token alterado (20 s).** *DevTools → Application → Session Storage → `dashboard.session` → cambiar un carácter del token → recargar.*
> «Si alguien altera el token, la firma deja de coincidir. El servidor responde que el token no es válido o ya venció, y la aplicación regresa al inicio de sesión sin mostrar una sola cifra.»

**3. Cuenta de otra empresa (20 s).** *En GraphiQL, pedir la serie de la «Cuenta ajena».*
> «Si pido una cuenta de otra empresa, el servidor responde “Cuenta no disponible”, el mismo mensaje que para una cuenta que no existe. No revela su nombre ni sus importes, ni confirma que exista.»

---

## Bloque 5 · Validación y cierre (6:00 – 8:00)

**Mateo (6:00 – 7:00).** *Terminal con `python -m unittest pruebas.test_unidad3_actividad4_series -v` (13 pruebas en verde) o `python pruebas/unidad3_actividad4_evidencias.py` (10/10 contra el API).*
> «Para no engañarnos usamos dos conjuntos de datos. El de control tiene seis movimientos y resultados calculados a mano; con él comprobamos las fórmulas. El de visualización es noviembre completo, con cuatro cuentas y 44 movimientos, para ver tendencias.
>
> Las pruebas automáticas revisan el cierre de Banco, Caja en rojo, Ahorro en cero, la línea de la empresa, que la suma de las cuentas dé el total y que no se pueda leer una cuenta ajena. Los diez casos, de G01 a G10, dan lo esperado contra el API y están documentados con capturas. Mi parte fue la integración, los datos de demostración y las evidencias.»

**Ariff (7:00 – 8:00).**
> «Lo más difícil fue que la gráfica cuadrara al centavo con el balance. La serie y el balance se leen en dos consultas, y un movimiento registrado entre las dos podía desalinearlas. Lo resolvimos en el servidor: compara el último punto con el cierre, reintenta una vez y, si aún no cuadra, devuelve un error en lugar de una gráfica equivocada.
>
> Como pendiente reconocemos **[completar con honestidad]**.
>
> La gráfica que mejor comunica es la de movimientos con saldo acumulado: en una sola vista se ve cuándo entró el dinero, cuándo salió y si la cuenta terminó en rojo. Antes de usar datos reales agregaríamos **[completar: una mejora concreta]**. Gracias, ¿preguntas?»

Sugerencias para completar, tomadas de lo que se observa en el proyecto (confírmenlas antes de decirlas):
- **Pendiente:** la sesión dura 30 minutos (`JWT_EXPIRE_MINUTES=30`) y no se renueva sola; al vencer, hay que volver a iniciar sesión.
- **Mejora antes de datos reales:** renovar la sesión sin salir de la pantalla, o permitir períodos de más de un año (hoy el máximo es 366 días).

---

## Preguntas esperadas (los cuatro deben poder responderlas)

| Pregunta | Respuesta |
|---|---|
| ¿De dónde sale un punto de la gráfica? | Del servidor: la suma de ingresos y egresos activos de ese día, según la fecha del movimiento, aplicada al saldo del día anterior. |
| ¿Por qué el último saldo coincide con el balance? | La serie parte del saldo inicial del balance y suma el neto de cada día. El servicio comprueba que el último punto sea igual al cierre antes de responder. |
| ¿Qué pasa con un día sin movimientos? | Aparece una vez con 0.00 en ingresos y egresos, y conserva el saldo del día anterior. |
| ¿Cómo se impide leer otra empresa? | La empresa sale del token firmado. Una cuenta ajena recibe «Cuenta no disponible», igual que una inexistente. |
| ¿Dónde se validan los permisos? | En el servidor, antes de leer datos. Ocultar un botón en la pantalla no es seguridad. |
| ¿Por qué Decimal y no float? | Con punto flotante, 0.1 + 0.2 no da 0.3. Con dinero no se puede perder un centavo: Decimal en el servidor y centavos enteros en el cliente. |
| ¿Por qué no una gráfica de pastel? | Los saldos pueden ser negativos y una rebanada negativa no tiene interpretación. |
| ¿Qué hizo cada integrante? | Ariff: diseño de vistas · Fernando: frontend · Joaquín: backend y cálculo · Mateo: integración, datos y evidencias. |

## Lista previa

- [ ] En la raíz del repo: `docker compose up -d` (PostgreSQL y API en el puerto 8004).
- [ ] `python pruebas/unidad3_actividad4_datos.py --restaurar` para dejar exactamente los datos de `datos_demo.md`.
- [ ] En `dashboard/`: `npm run dev` (puerto 5173). Iniciar sesión con Valeria **justo antes** de exponer: el token dura 30 minutos.
- [ ] GraphiQL abierto en otra pestaña (http://localhost:8004/graphql), con el token de Valeria en los headers y la mutación del ingreso de 1,234.56 lista.
- [ ] Credenciales de Pedro a la mano y DevTools listo en la pestaña de Session Storage.
- [ ] Zoom del navegador al 125 % para el proyector.
- [ ] Respaldo: la presentación (↓ desde «Demo en vivo» recorre la demo completa) y las capturas de `docs/Unidad3Actividad4/evidencias/`. Primero se intenta en vivo.
- [ ] Ensayo con cronómetro (tecla N en la presentación). Si un bloque se pasa, se recorta el texto, no la demostración.
- [ ] Después de exponer: `python pruebas/unidad3_actividad4_datos.py --restaurar` para quitar el ingreso de G10.

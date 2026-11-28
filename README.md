# Silpanchería El Valle — SILPAN AI

Prototipo para ayudar a **Silpanchería El Valle**, un negocio gastronómico de Cochabamba, a coordinar pedidos, preparación e inventario y a entender cómo los cambios de precios afectan el costo de sus platos.

> **Estado del prototipo:** Angular ya tiene inicio de sesión y clientes para menú, pedidos, comandas, inventario y administración. Las rutas correspondientes están implementadas en la API; el flujo completo aún debe comprobarse contra la base de demostración antes del pitch.

## Problema y solución

En restaurantes pequeños, los pedidos, el inventario y los costos suelen controlarse en papel o en hojas separadas. Eso dificulta coordinar cocina y barra, anticipar faltantes y mantener márgenes actualizados cuando sube el precio de un ingrediente.

SILPAN AI centraliza el flujo de un pedido y calcula consumos y costos con reglas deterministas. Para apoyar al administrador, puede consultar Gemini con los datos del negocio y comparar su sugerencia de compra con una regla tradicional de reposición. La IA recomienda; no descuenta inventario, no cambia precios ni realiza compras.

## Usuarios y alcance del MVP

- **Caja:** registra pedidos para mesa o para llevar y consulta el total.
- **Cocina y barra:** reciben las líneas que corresponden a su área y actualizan el avance de preparación.
- **Administración:** revisa ventas, existencias, alertas, precios, costos, márgenes, mermas y recomendaciones.

El catálogo oficial contiene 5 productos y 13 insumos, con cantidades normalizadas en gramos, mililitros y unidades. El PDF del paquete de datos menciona 12 insumos en su introducción, pero las tablas oficiales y el desafío enumeran 13, incluido el envase `INS-13`.

## Demostración oficial

La demo debe recorrer el cambio de precio y los tres pedidos oficiales de hora pico. Para cargar todo el escenario en una operación, el backend ofrece `POST /api/demo/scenario`; requiere iniciar sesión como administrador y `DEMO_MODE=true` en una base dedicada. **Restablece el inventario al stock inicial** y reemplaza pedidos marcados como demo. Para una secuencia paso a paso, usa primero `POST /api/admin/prices/beef-demo` y registra los tres pedidos con `POST /api/orders`; no combines ambas alternativas en la misma ejecución.

| Pedido | Modalidad | Productos | Total |
|---|---|---|---:|
| 101 | Mesa 3 | 6 silpanchos clásicos + 4 jugos de naranja | Bs 208 |
| 102 | Para llevar | 4 silpanchos clásicos + 4 trancapechos + 2 sodas | Bs 200 |
| 103 | Mesa 1 | 2 trancapechos + 2 jugos de naranja + 2 sodas | Bs 80 |

El pedido 102 consume 8 envases desechables. Los tres pedidos suman **Bs 488** y deben producir estas comprobaciones clave:

- Carne: 2.500 g iniciales − 2.060 g consumidos = **440 g** (mínimo: 1.500 g; alerta).
- Naranja: 3.500 g iniciales − 3.000 g consumidos = **500 g** (mínimo: 2.000 g; alerta).
- Soda: 48 unidades iniciales − 4 = **44 unidades** (mínimo: 20; sin alerta).
- Envases: 100 unidades iniciales − 8 = **92 unidades**.
- Al subir la carne de Bs 48/kg a Bs 56/kg, los costos y márgenes esperados son:

| Producto | Costo actualizado | Margen bruto actualizado |
|---|---:|---:|
| Silpancho clásico | Bs 12,52 | 55,3 % |
| Silpancho especial | Bs 17,00 | 51,4 % |
| Trancapecho | Bs 10,43 | 52,6 % |

Estos valores vienen del caso de evaluación; sirven como resultados esperados para revisar la demo.

## Inteligencia artificial y evidencia

La API ofrece `GET /api/admin/recommendations`. Reúne existencias, mínimos, historial de precios, recetas y ventas, guarda la recomendación para revisión posterior y devuelve:

1. **Referencia tradicional:** compra la diferencia entre stock actual y mínimo: `max(0, mínimo − stock)`.
2. **Estimación estadística local:** calcula uso medio diario desde las ventas históricas y sugiere cubrir el mayor valor entre 1,25 veces el mínimo y dos días de ese consumo. Es una heurística transparente, no un modelo entrenado.
3. **Análisis generativo opcional:** si existe `GEMINI_API_KEY`, envía el inventario, historial de precios y ventas al modelo configurado en `GEMINI_MODEL` (por defecto `gemini-2.5-flash`) para obtener una explicación en español. Esta respuesta es texto libre; las cantidades numéricas las calcula la regla local.
4. **Evidencia y revisión:** devuelve los datos y sugerencias calculados, guarda el registro y permite que administración lo apruebe o descarte. La respuesta del modelo no se aplica automáticamente.

Si Gemini no está configurado o falla, la estimación local sigue disponible. No se debe presentar una respuesta del modelo como validada ni atribuirle una mejora sin registrar casos de evaluación y comparar sus resultados con la referencia tradicional.

## Impacto, supuestos y sostenibilidad

El resultado esperado del prototipo es reducir la coordinación manual entre caja, cocina y barra, y hacer visibles los faltantes y cambios de margen durante el servicio. El caso oficial permite comprobar consumos y costos, pero no aporta mediciones de tiempo ahorrado ni datos de un restaurante en operación; por eso este proyecto no afirma ahorros reales.

Supuestos explícitos del caso:

- Las recetas oficiales representan una porción y sus unidades coinciden con las del inventario.
- Cada plato para llevar consume un envase `INS-13`.
- El precio de la carne cambia de Bs 48/kg a Bs 56/kg; la conversión usada por las recetas es Bs 0,048/g a Bs 0,056/g.
- El paquete de ventas es pequeño y corresponde al ejercicio de evaluación; no basta por sí solo para afirmar una predicción general de demanda.

La arquitectura separa la interfaz Angular, una API desplegable como función serverless y la base PostgreSQL. Los movimientos de stock y los costos se calculan sin llamadas al modelo; Gemini se consulta solo al pedir recomendaciones, lo que evita usar tokens en cada pedido. El costo de operación depende de los planes elegidos para Vercel, Neon y Gemini y todavía debe medirse antes de un despliegue comercial. El administrador mantiene precios, stock y mermas; el equipo técnico mantiene el servicio, el esquema y las claves.

En el estado actual no hay modo offline ni interfaz en inglés, así que el equipo no debe atribuirse esos puntos de bono todavía.

## Datos, privacidad y uso responsable

- Se utiliza el paquete oficial de datos entregado para el reto; no se incluyen datos personales de clientes.
- Las cantidades y costos de inventario, recetas, pedidos y márgenes se calculan en el backend con datos estructurados. El modelo generativo no es la fuente oficial de esos cálculos.
- Las respuestas del modelo pueden contener errores. El administrador debe revisar cualquier sugerencia antes de actuar; la IA no ejecuta compras ni modifica existencias.
- No guardar secretos ni credenciales en Git. Usar una base aislada de demostración para el escenario oficial.
- Las cifras de impacto deben presentarse como resultados del caso, no como ahorros medidos en un restaurante real.

## Tecnologías y arquitectura

- **Frontend:** Angular, TypeScript y SCSS. Vistas públicas y navegación según los perfiles Caja, Cocina/Barra y Administración.
- **Backend:** Node.js, Express y PostgreSQL/Neon. Las operaciones de pedidos y consumo se ejecutan en transacciones; la API aplica roles con JWT.
- **IA opcional:** Gemini API para recomendaciones de compra basadas en el inventario, precios históricos y ventas disponibles.
- **Despliegue previsto para la API:** Vercel Functions. La configuración completa está en [`backend/README.md`](backend/README.md).

El inicio de sesión real usa el token JWT de la API. La opción **modo demostración** solo cambia la navegación local: no autentica, no concede permisos en el backend y no debe usarse para registrar operaciones reales.

## Estado de integración

Los clientes Angular llaman rutas relativas `/api/...`. El frontend y el backend ya tienen estos contratos implementados:

| Área | Situación en el código actual |
|---|---|
| Acceso | `POST /api/auth/login` y `GET /api/me` entregan y validan la sesión JWT. |
| Caja | `GET /api/products` y `POST/GET /api/orders` cargan catálogo, crean pedidos y consultan ventas. |
| Cocina y barra | `GET /api/kitchen/orders` separa comandas por área; `PATCH /api/orders/:id/status` guarda el avance de cada área. |
| Administración | Dashboard, costos, precios, inventario, recomendaciones y revisión/historial tienen rutas en el backend. |
| Desarrollo local | [`frontend/proxy.conf.json`](frontend/proxy.conf.json) reenvía `/api` desde Angular en `localhost:4200` hacia Express en `localhost:3000`. |

El contrato de referencia está en [`docs/contrato-frontend-backend.md`](docs/contrato-frontend-backend.md). Antes del pitch, comprueba el inicio de sesión y el escenario completo con la misma base de demo que usarás frente al jurado.

## Ejecución local

### Requisitos

- Node.js 22.22.3 o superior y npm (la API por sí sola requiere Node.js 20 o superior).
- Una base PostgreSQL compatible, por ejemplo Neon.
- Una clave de Gemini solo si se quiere habilitar la recomendación generativa.

### 1. Configurar y ejecutar el backend

Desde `backend/`, instala las dependencias bloqueadas:

```bash
cd backend
npm ci
```

Prepara `backend/.env` desde la plantilla (no subas el archivo con secretos a Git):

```dotenv
cp .env.example .env
```

Completa `DATABASE_URL`, `JWT_SECRET` (mínimo 32 caracteres), `ADMIN_NAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD` (mínimo 16 caracteres). Conserva `CORS_ORIGIN` para el frontend local. Deja `DEMO_MODE=true` solo si la base es dedicada a demostraciones: el escenario oficial restablece el inventario y reemplaza los pedidos marcados como demo. `GEMINI_API_KEY` es opcional.

Inicializa el esquema, carga el catálogo oficial y crea el administrador:

```bash
npm run migrate
npm run seed
npm start
```

En una base nueva, crea el administrador una sola vez con `npm run admin:create`. Si ya existe una cuenta admin, omite ese paso; el script no la reemplaza.

`npm run seed` carga los 5 productos, 13 insumos, 8 proveedores, recetas, 10 precios históricos, 12 registros de venta y 6 mermas. No sobrescribe el stock existente. Los pedidos 101–103 se crean al ejecutar el escenario de demostración.

La API queda en `http://localhost:3000`. Comprueba la conexión a la base con:

```bash
curl http://localhost:3000/api/health
```

### 2. Ejecutar el frontend

En otra terminal:

```bash
cd frontend
npm ci
npm start
```

Angular queda normalmente en `http://localhost:4200`; el proxy incluido envía sus llamadas `/api` a `http://localhost:3000`.

### 3. Preparar el escenario de demostración en la API

Con el backend y la base de demo activos:

1. Inicia sesión mediante `POST /api/auth/login` con el administrador creado y conserva el token devuelto.
2. Llama a `POST /api/demo/scenario` con `Authorization: Bearer <TOKEN>`.
3. Revisa `GET /api/orders`, `GET /api/inventory`, `GET /api/stock-alerts` y `GET /api/admin/recommendations`, según el rol y la sesión. Para recalcular el efecto del precio por separado, usa `POST /api/admin/prices/beef-demo` antes de registrar los pedidos.

La ruta del escenario reinicia el stock y vuelve a insertar pedidos; no la ejecutes en una base con datos reales. Para conocer los cuerpos y permisos exactos, consulta [`backend/README.md`](backend/README.md).

## Pruebas disponibles

Desde `backend/`:

```bash
npm test
npm run check
```

Las pruebas unitarias cubren el tamaño del catálogo, la integridad de las recetas, los saldos oficiales de carne/naranja/soda/envases y el cambio de costo del silpancho clásico. La calidad de las recomendaciones Gemini aún debe evaluarse con casos y métricas propios antes de afirmar una mejora.

## Estructura del repositorio

```text
backend/   API, esquema PostgreSQL, catálogo, scripts y pruebas
frontend/  aplicación Angular
docs/      contrato propuesto para la integración frontend–backend
output/    reglamento, desafío y paquete oficial de datos en PDF
```

## Declaración de uso de IA

- **ChatGPT/Codex:** asistencia para crear el scaffold inicial de Angular, revisar los documentos oficiales y redactar este README. El equipo revisa y decide qué integrar en el producto.
- **Gemini API (opcional en ejecución):** genera sugerencias de compra a partir de existencias, mínimos, historial de precios y ventas. Solo se invoca si está configurada `GEMINI_API_KEY`; no es necesaria para las reglas deterministas de pedidos, stock o costos.
- **Decisiones del equipo:** el alcance de los perfiles, los datos del caso y las reglas deterministas de recetas, precios y consumos corresponden al equipo. La decisión final sobre una compra corresponde al administrador.
- **Riesgos y mitigación:** Gemini puede equivocarse o sugerir cantidades inadecuadas. El prompt limita el análisis a los datos entregados, la respuesta se compara con una referencia tradicional y no se aplica automáticamente. La salida debe revisarse por una persona; el equipo no debe afirmar una precisión que no haya medido.

Esta declaración cubre las herramientas y usos conocidos en este repositorio. Antes de la entrega, el equipo debe añadir cualquier herramienta de IA adicional que haya utilizado y verificar que todos los integrantes puedan explicar el código y las decisiones presentadas.

## Documentos del reto

- [Desafío oficial](output/Desafio%20Hackathon%20Cbba..pdf)
- [Paquete de datos oficial](output/Paquete%20de%20Datos%20-Hackathon%20Cochabamba.pdf)
- [Reglamento regional 2026](output/COCHABAMBA%20Reglamento%20Hackathon%20Regional%202026.pdf)

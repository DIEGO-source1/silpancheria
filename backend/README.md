# SILPAN AI — Backend completo

**IMPORTANTE:** extrae el contenido de este ZIP directamente en la carpeta raíz del repositorio `silpancheria`. Al terminar, `package.json` y `.env.example` deben quedar visibles en esa misma carpeta; no ejecutes npm desde una carpeta superior o inferior.

Backend independiente para Silpanchería El Valle (Hackathon Cochabamba 2026).

## Stack
- Node.js 20+
- Express 4
- PostgreSQL / Neon (Neon serverless Pool en Vercel; pg local)
- JWT + bcrypt
- Gemini API opcional
- Vercel Functions (un único entrypoint `api/index.js`)

## Instalación local
1. Instala Node.js 20 o superior.
2. En esta carpeta ejecuta:
   ```bash
   npm install
   ```
3. Copia `.env.example` a `.env` y configura:
   - `DATABASE_URL`: connection string de la nueva base Neon.
   - `JWT_SECRET`: secreto aleatorio de al menos 32 caracteres.
   - `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`: credenciales iniciales. La contraseña debe tener 16 caracteres como mínimo.
   - `CORS_ORIGIN`: URL exacta del frontend.
   - `GEMINI_API_KEY`: opcional.
4. Ejecuta:
   ```bash
   npm run migrate
   npm run seed
   npm run admin:create
   npm start
   ```
5. Health check: `http://localhost:3000/api/health`.

## Despliegue Vercel
- Importa el repositorio nuevo.
- Root Directory: `backend` si subes el monorepo; si este ZIP es la raíz del repositorio, deja Root Directory en `.`.
- Framework Preset: Other.
- Build Command: vacío o `npm run check`.
- Output Directory: vacío.
- Instala dependencias con `npm install`.
- Configura las variables de `.env.example` en Vercel (Production y Preview según corresponda). `DATABASE_URL` debe ser la cadena pooled de Neon. Tras cambiar cualquier variable, crea un nuevo deployment.
- Despliega. El entrypoint serverless único es `api/index.js`; `vercel.json` reescribe `/api/:path*` hacia esa función.
- Ejecuta migración y seed una sola vez desde un entorno local seguro apuntando a la Neon nueva. No ejecutes seed sobre una base con operaciones reales: el seed no sobrescribe stock existente, pero actualiza datos de catálogo.

## Crear administrador
`npm run admin:create` crea un único admin. Si ya existe uno, no lo sobrescribe. No poner contraseñas en Git ni compartir `.env`.

## Roles
- `admin`: dashboard, inventario, precios, proveedores, mermas, usuarios y recomendaciones.
- `cashier`: registro de pedidos y consulta de pedidos.
- `kitchen`: inventario, comandas y estados.

Registro público crea cuentas `cashier`; el administrador puede crear usuarios `kitchen` mediante endpoint protegido.

## Flujo operativo solicitado
1. Caja consulta `GET /api/products`, presenta el total en frontend y confirma con `POST /api/orders`.
2. `POST /api/orders` valida stock, crea pedido y detalle, descuenta recetas y envases para llevar dentro de una sola transacción SQL y devuelve comandas por Cocina/Barra.
3. Cocina/Barra consultan `GET /api/kitchen/orders`; actualizan cada área con `PATCH /api/orders/:id/status` enviando `{ "area": "Cocina"|"Barra", "status": "Pendiente"|"En preparación"|"Listo" }`.
4. Inventario y alertas: `GET /api/inventory` y `GET /api/stock-alerts`.
5. Precio de carne: `POST /api/admin/prices/beef-demo` registra INS-01 a Bs 0,056/g y `GET /api/admin/costs` devuelve costos y márgenes actualizados.
6. Compras: `GET /api/admin/recommendations` calcula regla tradicional (mínimo menos stock), estima sugerencia contextual y, si hay `GEMINI_API_KEY`, genera explicación con Gemini. Devuelve `recommendationId`.
7. El administrador revisa: `PATCH /api/admin/recommendations/:id/review` con `{"decision":"Aprobada"}` o `{"decision":"Descartada","note":"..."}`.

## Endpoints
- `GET /api/ping` (liveness, no requiere base de datos)
- `GET /api/health` (comprueba Neon y si el esquema ya fue migrado)
- `POST /api/auth/login`
- `POST /api/auth/register`
- `GET /api/me`
- `GET /api/dashboard` (admin)
- `GET /api/products`
- `GET /api/recipes`
- `GET /api/inventory` (admin/kitchen)
- `GET /api/suppliers` (admin)
- `GET /api/orders` (auth)
- `POST /api/orders` (admin/cashier)
- `GET /api/kitchen/orders` (admin/kitchen)
- `PATCH /api/orders/:id/status` (admin/kitchen)
- `GET /api/stock-alerts` (admin/kitchen)
- `POST /api/admin/prices` (admin)
- `POST /api/admin/prices/beef-demo` (admin)
- `GET/POST /api/admin/waste` (admin)
- `GET/POST /api/admin/users` (admin)
- `PATCH /api/admin/users/:id/active` (admin)
- `GET /api/admin/recommendations` (admin; Gemini si se configura; crea revisión pendiente)\n- `PATCH /api/admin/recommendations/:id/review` (admin; aprobar o descartar)\n- `GET /api/admin/recommendations/history` (admin)\n- `GET /api/admin/costs` (admin)
- `POST /api/demo/scenario` (admin y `DEMO_MODE=true`; reinicia stock a inicial y genera pedidos oficiales; solo base demo)
- `POST /api/admin/bootstrap` (bootstrap protegido por `ADMIN_BOOTSTRAP_SECRET`; alternativa a script local)

## Reglas de negocio
- Consumo = receta × cantidad pedida.
- Para llevar: un envase INS-13 por cada plato.
- Pedido, detalle, movimientos y descuentos ocurren en una transacción PostgreSQL.
- Se bloquea el pedido si no hay stock suficiente.
- Costos y márgenes se calculan desde recetas y costos unitarios vigentes.
- Las compras sugeridas por IA son apoyo y requieren aprobación humana.

## Pruebas
```bash
npm test
npm run check
```
Las pruebas unitarias cubren catálogo, integridad de recetas, stock final del caso y alza de costo de carne. Ejecuta pruebas de integración contra Neon de prueba antes de producción.


## Vercel routing fix

The API uses `api/[...path].js` as a filesystem catch-all for `/api/*`. The `vercel.json` intentionally has no rewrite to `/api/index`; Vercel routes API paths directly to the catch-all function. Keep the Vercel Root Directory set to `backend`.

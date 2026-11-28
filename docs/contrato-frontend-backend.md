# Contrato frontend/backend

Este documento describe cómo el frontend Angular consume la API que ya está en `backend/`. No agrega ni modifica endpoints, persistencia ni reglas de negocio. Las rutas y nombres siguientes se basan en `backend/README.md` y `backend/src/server.js` de la rama actual.

## Reglas de integración

- La API valida pedidos, calcula totales, descuenta recetas y envases, verifica existencias y calcula costos. El frontend presenta las respuestas sin repetir esos cálculos como fuente oficial.
- Los IDs siguen el paquete de datos (`PROD-01`–`PROD-05`, `INS-01`–`INS-13`). Los importes están en Bs; los precios de insumo recibidos en `unitCost` ya deben estar normalizados a la unidad de receta.
- El backend usa roles `admin`, `cashier` y `kitchen`. El mapeo visual es `admin → administrador`, `cashier → caja`, `kitchen → cocina_barra`. En el perfil operativo, el frontend separa Cocina y Barra leyendo el campo `area` de las líneas del pedido.
- El selector local que existe hoy es únicamente navegación de demo; no autentica ni concede permisos en la API. Las operaciones protegidas requieren un token real.

## Endpoints existentes

| Uso frontend | Endpoint actual | Acceso y respuesta relevante |
|---|---|---|
| Salud de API | `GET /api/health` | Público; `{ ok, db, products }` |
| Catálogo | `GET /api/products` | Público; `id`, `name`, `category`, `area`, `price` |
| Iniciar sesión | `POST /api/auth/login` | Público; `{ token, user: { id, name, email, role } }` |
| Usuario de sesión | `GET /api/me` | Bearer token; `{ user: { id, name, email, role } }` |
| Recetas | `GET /api/recipes` | Público; filas con producto, insumo, cantidad, unidad, costo y subtotal |
| Crear pedido | `POST /api/orders` | `admin` o `cashier`; devuelve `{ order, consumption, alerts }` |
| Consultar pedidos | `GET /api/orders` | `admin`, `cashier` o `kitchen`; pedidos con líneas `items` y área |
| Comandas activas | `GET /api/kitchen/orders` | `admin` o `kitchen`; el frontend separa líneas por `area` |
| Avanzar estado | `PATCH /api/orders/{id}/status` | `admin` o `kitchen`; recibe `{ status }` |
| Existencias | `GET /api/inventory` | `admin` o `kitchen`; filas con `stock`, `minimum_stock`, `unit` |
| Alertas de stock | `GET /api/stock-alerts` | `admin` o `kitchen`; insumos bajo mínimo |
| Panel | `GET /api/dashboard` | Uso de administración; devuelve ventas, pedidos activos, alertas y costos |
| Aplicar alza oficial | `POST /api/admin/prices/beef-demo` | `admin`; aplica 56 Bs/kg y devuelve costos/márgenes |
| Cambiar otro costo | `POST /api/admin/prices` | `admin`; recibe `{ ingredientId, unitCost, note }` |
| Mermas | `GET/POST /api/admin/waste` | `admin`; el POST recibe `{ ingredientId, quantity, reason }` |
| Recomendaciones | `GET /api/admin/recommendations` | `admin`; devuelve `{ traditional, ai, source, requiresHumanApproval }` |
| Ejecutar escenario completo | `POST /api/demo/scenario` | `admin`; reinicia existencias al inicial, aplica el precio de carne y crea los pedidos oficiales |

Para el escenario completo, `POST /api/demo/scenario` debe ejecutarse solo cuando el usuario inicia o reinicia explícitamente la demo: la operación modifica existencias y crea pedidos. No llamarlo al cargar una página.

## Formas de datos que consume el frontend

### Inicio de sesión

```json
{ "email": "equipo@example.com", "password": "..." }
```

La respuesta contiene un token Bearer y el usuario. El frontend debe mapear el rol del backend al rol visual y guardar el token de forma coherente con la política de sesión del equipo. No guardar credenciales.

### Crear pedido

```json
{
  "mode": "Mesa",
  "tableNumber": 3,
  "items": [
    { "productId": "PROD-01", "quantity": 6 },
    { "productId": "PROD-04", "quantity": 4 }
  ]
}
```

`mode` debe ser `Mesa` o `Para llevar`. Para llevar, el servidor descuenta INS-13 por cada plato. La interfaz muestra el total y consumo que devuelva la API.

### Estados de pedidos

Los valores aceptados actualmente son `Pendiente`, `En preparación`, `Listo` y `Entregado`. Las líneas de pedido indican su área mediante valores del catálogo (`Cocina` o `Barra`); la pantalla operativa filtra esas líneas para mostrar la comanda correspondiente.

## Capacidades que todavía requieren coordinación

- No hay endpoint GET para consultar el historial de precios. `GET /api/suppliers` existe, pero solo devuelve proveedores y conteo de insumos.
- No hay endpoint PATCH/POST para guardar si el administrador aceptó o descartó una recomendación. La API indica `requiresHumanApproval`, pero la decisión no se persiste aún.
- No hay endpoint separado para márgenes: el panel devuelve costos y el endpoint `beef-demo` devuelve costos/márgenes después del alza.
- La documentación indica `GET /api/dashboard` como admin, pero el frontend debe tratarlo como ruta protegida y confirmar con backend que el montaje final exige Bearer token.

Si se acuerdan nuevos endpoints o cambia la forma de las respuestas, actualizar los tipos de `src/app/core/api/contracts.ts` y este documento en el mismo cambio frontend.

# Contrato propuesto entre frontend y backend

Este documento sirve para coordinar la integración. Describe lo que la interfaz necesita consumir; **no implementa endpoints ni lógica de negocio**. Acordar rutas, nombres y autenticación con quien desarrolla el backend antes de conectarlos.

## Reglas de integración

- La API es responsable de validar pedidos, sumar precios, descontar recetas y envases, actualizar existencias, emitir alertas y recalcular costos y márgenes.
- El frontend envía datos de entrada y presenta la respuesta del servidor; no vuelve a calcular esos valores como fuente oficial.
- Los identificadores de producto e insumo corresponden al paquete del reto (`PROD-01` a `PROD-05`, `INS-01` a `INS-13`).
- Cantidades se devuelven con su unidad normalizada: gramos (`g`), mililitros (`ml`) o unidades (`unid`). Los importes son bolivianos (`Bs`).
- La selección de perfil existente en el frontend es solo una vista de demostración. No equivale a autenticación ni autoriza operaciones del backend.

## Recursos que requiere la interfaz

| Uso en frontend | Operación propuesta | Respuesta mínima |
|---|---|---|
| Catálogo de caja | `GET /api/v1/products` | productos, precio, área y disponibilidad |
| Registrar pedido | `POST /api/v1/orders` | pedido guardado, total, estado, comandas y saldo de inventario |
| Ver comandas | `GET /api/v1/orders?area=cocina\|barra` | pedidos y líneas pendientes del área |
| Cambiar comanda | `PATCH /api/v1/orders/{id}/status` | nuevo estado y hora de actualización |
| Ver inventario | `GET /api/v1/inventory` | cantidad actual, unidad, mínimo y alerta |
| Actualizar precio | `POST /api/v1/ingredients/{id}/prices` | nuevo precio normalizado e impacto en costos |
| Panel de gestión | `GET /api/v1/admin/summary` | ventas y alertas agregadas |
| Costos y márgenes | `GET /api/v1/admin/margins` | precio de venta, costo vigente y margen por producto |
| Recomendaciones IA | `GET /api/v1/admin/recommendations` | recomendación, evidencia, comparación tradicional y estado de revisión |
| Revisar recomendación | `PATCH /api/v1/admin/recommendations/{id}` | decisión del administrador guardada |
| Reiniciar demo | `POST /api/v1/demo/reset` | confirmación del estado inicial del escenario |

Las rutas son una propuesta de contrato, no endpoints confirmados. Si el backend usa otras rutas o nombres, actualizar este documento y los tipos frontend en conjunto.

## Formas principales de datos

### Crear pedido

```json
{
  "mode": "mesa",
  "tableNumber": 3,
  "items": [
    { "productId": "PROD-01", "quantity": 6 },
    { "productId": "PROD-04", "quantity": 4 }
  ]
}
```

Para llevar se usa `mode: "para_llevar"`; la cantidad de envases se deriva de las unidades de platos según el caso y la calcula el backend. El cliente no debe enviar un saldo de inventario calculado.

### Pedido guardado

```json
{
  "id": "pedido-101",
  "number": 101,
  "mode": "mesa",
  "tableNumber": 3,
  "status": "pendiente",
  "totalBs": 208,
  "createdAt": "2026-11-28T12:15:00-04:00",
  "commands": [
    { "area": "cocina", "status": "pendiente", "itemCount": 6 },
    { "area": "barra", "status": "pendiente", "itemCount": 4 }
  ],
  "stockAlerts": []
}
```

Los valores del ejemplo son ilustrativos del escenario oficial. El frontend presenta la respuesta recibida; no crea números de pedido ni inventario de forma independiente.

### Inventario

```json
{
  "ingredientId": "INS-01",
  "name": "Carne de res",
  "unit": "g",
  "currentStock": 440,
  "minimumStock": 1500,
  "alert": true
}
```

### Actualizar precio de compra

```json
{
  "supplierId": "PROV-01",
  "purchasePrice": 56,
  "purchaseUnit": "kg",
  "currency": "BOB",
  "effectiveDate": "2026-11-28"
}
```

La API normaliza el precio para las recetas y devuelve los nuevos costos y márgenes. Para el caso de carne, `56 Bs/kg` equivale a `0,056 Bs/g`.

### Recomendación de IA

Cada recomendación debe incluir `id`, `type`, `summary`, `reasoning`, `evidence`, `traditionalComparison`, `status` y las acciones sugeridas. El estado de revisión debe permitir al administrador aceptar o descartar la propuesta sin aplicarla automáticamente.

## Estados y errores

- Estados de preparación visibles: `pendiente`, `en_preparacion`, `listo`.
- Áreas visibles: `cocina`, `barra`.
- Modos de pedido: `mesa`, `para_llevar`.
- Las respuestas de error deberían incluir un código estable y un mensaje legible, por ejemplo `{ "code": "STOCK_INSUFICIENTE", "message": "No hay existencias suficientes." }`.
- Para la demo, acordar con backend una forma segura de volver al stock inicial y procesar los pedidos 101–103 una sola vez.

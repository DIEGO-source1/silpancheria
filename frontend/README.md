# Frontend — Silpanchería El Valle

Interfaz Angular para Caja, Cocina/Barra y Administración. La lógica del negocio, la persistencia, los descuentos de inventario y los cálculos de costos pertenecen al backend.

## Desarrollo local

```bash
npm install
npm start
```

La aplicación se sirve en `http://localhost:4200/`.

## Estructura

- `src/app/core/`: estado local de la demo, guardas de ruta, navegación por perfil y tipos para las respuestas de la API.
- `src/app/features/public/`: portada pública.
- `src/app/features/access/`: selector frontal de perfil para la demo.
- `src/app/features/workspace/`: espacio autenticado de demostración, composición del menú y páginas de entrada.
- `src/app/features/cashier/`, `service/` y `administration/`: rutas independientes para cada área.
- `src/app/shared/navigation/`: navbar público, navbar de sesión y sidebar reutilizables.
- `src/app/shared/ui/`: marca e iconos compartidos.

## Integración con la API

El contrato frontend/backend está en [`../docs/contrato-frontend-backend.md`](../docs/contrato-frontend-backend.md). Sus rutas son una propuesta que debe acordarse con el compañero a cargo del backend antes de implementar el cliente HTTP.

El modo de demostración cambia la vista activa en `sessionStorage`; no crea usuarios ni envía credenciales. Al conectar una sesión real, el navbar y las guardas deberán consumir el rol devuelto por la API. Los tipos frontend para productos, pedidos, inventario, márgenes y recomendaciones están en `src/app/core/api/contracts.ts`.

## Alcance actual

Esta primera etapa entrega navegación, permisos de vista, rutas por feature y espacios preparados para datos de la API. Las pantallas operativas se completarán en las siguientes etapas del frontend.

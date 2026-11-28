# Silpanchería El Valle

Aplicación para el caso de gestión inteligente de la Hackathon Cochabamba 2026. Este repositorio contiene el frontend Angular y la propuesta de contrato para coordinar su conexión con la API, que desarrolla otro integrante del equipo.

## Frontend

La interfaz se encuentra en [`frontend/`](frontend/README.md). Consulta [`docs/contrato-frontend-backend.md`](docs/contrato-frontend-backend.md) para revisar las rutas y estructuras de datos que necesita consumir.

El selector local de perfiles solo permite recorrer las vistas de Caja, Cocina/Barra y Administración durante la demo. No representa autenticación real. El frontend no recalcula costos ni descuenta inventario: presentará los valores que responda la API.

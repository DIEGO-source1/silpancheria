# Seguridad y operación
- Nunca subir `.env`; el `.gitignore` lo excluye.
- Rotar cualquier secreto que se haya compartido.
- Usar HTTPS y `JWT_SECRET` aleatorio de 32+ caracteres.
- Configurar `CORS_ORIGIN` con el dominio exacto del frontend.
- El endpoint `/api/demo/scenario` requiere admin y reinicia existencias a stock inicial; usar solo en una base de demostración.
- Crear el administrador con `npm run admin:create`; no compartir contraseñas.
- `/api/admin/bootstrap` requiere `ADMIN_BOOTSTRAP_SECRET`; quitarlo tras bootstrap si se utiliza.
- No usar datos personales reales sin autorización.

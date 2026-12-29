# Despliegue con Docker Compose

Levanta la base de datos, la API y la web con un solo comando, desde la raíz del proyecto.

## Configurar

Se necesitan `JWT_SECRET`, `INITIAL_ADMIN_EMAIL` e `INITIAL_ADMIN_PASSWORD` (12 a 128 caracteres). Compose los lee de `.env` en la raíz o de `backend/.env`; si existen ambos, manda el de la raíz. En una copia nueva:

```bash
cp .env.example .env
openssl rand -base64 48   # valor para JWT_SECRET
```

Un valor con `#` o `$` debe ir entre comillas simples.

## Arrancar

```bash
docker compose up --build
```

| Servicio | Dirección | Qué hace |
|---|---|---|
| `frontend` | http://localhost:8080 | Nginx con la SPA; reenvía `/api` al backend |
| `backend` | http://localhost:3001/api (Swagger en `/api/docs`) | Aplica migraciones y seed y levanta la API |
| `db` | `localhost:5432` | PostgreSQL con volumen persistente |

Los puertos del equipo se cambian con `WEB_PORT`, `API_PORT` y `DB_PORT`, por ejemplo `API_PORT=3002 docker compose up --build` si el 3001 está ocupado.

## Migraciones y seed

Se ejecutan en cada arranque del backend y son repetibles:

- Las migraciones solo aplican las pendientes.
- El usuario inicial se crea, o se actualiza su contraseña, según las variables.
- Los clientes, productos y la factura de ejemplo solo se cargan en una base sin clientes ni productos, para no deshacer cambios.

`docker compose down` detiene todo y conserva los datos; `docker compose down -v` los **borra**.

## Desarrollo sin contenedores

```bash
docker compose up -d db
cd backend && npm ci && npx prisma generate && npx prisma migrate deploy && npm run prisma:seed && npm run start:dev
cd frontend && npm ci && npm run dev      # http://localhost:5173
```

Pruebas, desde `backend/`: `npm test`, `npm run test:integration` y `npm run test:e2e` (las dos últimas necesitan PostgreSQL y escriben en la base de `DATABASE_URL`).

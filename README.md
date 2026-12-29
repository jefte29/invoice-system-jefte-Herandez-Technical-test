# Invoicer

Aplicación de facturación: clientes, productos y servicios, facturas con ITBMS y numeración consecutiva, reporte mensual e inicio de sesión.

NestJS · Prisma · PostgreSQL · React · Vite

## Levantar el proyecto

Solo se necesita [Docker](https://docs.docker.com/get-docker/) con Compose 2.24 o posterior.

**1. Clonar y crear el `.env`**

```bash
git clone <URL-del-repositorio> invoicer
cd invoicer
cp .env.example .env
```

**2. Completar tres valores en `.env`** (el resto puede quedar como está)

| Variable | Qué poner |
|---|---|
| `JWT_SECRET` | Una clave aleatoria de al menos 32 caracteres: `openssl rand -base64 48` |
| `INITIAL_ADMIN_EMAIL` | El correo con el que se iniciará sesión |
| `INITIAL_ADMIN_PASSWORD` | La contraseña, de 12 a 128 caracteres; si tiene `#` o `$`, entre comillas simples |

**3. Arrancar**

```bash
docker compose up --build
```

Abrir **http://localhost:8080** e iniciar sesión con ese correo y contraseña. La base de datos, las migraciones y los datos de ejemplo se preparan solos.

Si el backend se reinicia una y otra vez, falta o no es válido alguno de los tres valores: `docker compose logs backend` indica cuál.

Este entorno es para uso local por HTTP; publicarlo en un servidor requiere HTTPS.

## Migraciones, seed y pruebas

Con Compose, las migraciones y el seed se ejecutan solos al arrancar el backend. Para repetirlos a mano:

```bash
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npm run prisma:seed
```

Las pruebas se ejecutan fuera de Docker y necesitan Node.js 24, npm y el `.env` de la raíz completado. Las e2e y las de integración escriben datos de prueba en la base que indique `DATABASE_URL`.

```bash
docker compose up -d db
cd backend
npm ci
npm run prisma:generate
export DATABASE_URL='postgresql://invoicer:invoicer_dev@localhost:5432/invoicer?schema=public'
npx prisma migrate deploy
npm test                  # unitarias
npm run test:e2e          # endpoints
npm run test:integration  # PostgreSQL: numeración y concurrencia
```

Para ejecutar el backend y el frontend sin contenedores, ver [backend/README.md](backend/README.md).

## Documentación

- [Resumen de decisiones arquitectónicas](docs/resumen-decisiones.md) (una página)
- [Despliegue con Docker, puertos y desarrollo sin contenedores](docs/despliegue-docker.md)
- [Arquitectura](docs/architecture/architecture-overview.md)
- [Diagramas entidad-relación y de clases](docs/diagrams/diagramas.md)
- Decisiones: [errores y contrato HTTP](docs/decisions/ADR-001-error-handling-http-contract.md) · [React](docs/decisions/ADR-002-react-en-lugar-de-vue.md) · [autenticación](docs/decisions/ADR-003-cookie-jwt-authentication.md)
- [Reporte mensual](docs/decisions/ADR-004-mensual.md)
- API: http://localhost:3001/api/docs (con el proyecto levantado)

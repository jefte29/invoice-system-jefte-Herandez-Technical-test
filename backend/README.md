# Backend

**Autor:** Jefte Hernandez dev JR

## Instalación y ejecución sin Docker

Requiere Node.js, npm y PostgreSQL instalado y en ejecución.

Desde la raíz del proyecto, crea el archivo de entorno y configura `DATABASE_URL`, `JWT_SECRET`, `INITIAL_ADMIN_EMAIL` e `INITIAL_ADMIN_PASSWORD`:

```bash
cp -n .env.example .env
```

Desde la carpeta `backend`:

```bash
npm ci
npm run prisma:generate
npx prisma migrate deploy
npm run prisma:seed
npm run start:dev
```

La API inicia en `http://localhost:3001/api`.

## Dependencias principales

`npm ci` instala las dependencias registradas en `package-lock.json`, incluyendo NestJS, Prisma, validación, JWT y `cookie-parser`. No es necesario instalar Nest CLI globalmente.

Jest ya está instalado y configurado para las pruebas:

```bash
npm test -- --runInBand
npm run test:e2e
```

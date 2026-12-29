FROM node:24.24.0-bookworm-slim

RUN apt-get update \
  && apt-get install --no-install-recommends -y openssl \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN DATABASE_URL="postgresql://invoicer:invoicer_dev@db:5432/invoicer?schema=public" npx prisma generate
RUN npm run build

ENV NODE_ENV=production

EXPOSE 3001

# El proceso no necesita privilegios
USER node

# Las migraciones y el seed son repetibles: se aplican en cada arranque antes de servir
CMD ["sh", "-c", "npx prisma migrate deploy && npm run prisma:seed && exec node dist/main"]

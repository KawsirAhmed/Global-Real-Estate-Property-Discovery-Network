FROM node:20-alpine AS builder

WORKDIR /app

# Install build dependencies for native modules
RUN apk add --no-cache python3 make g++ openssl3

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci

COPY tsconfig.json ./
COPY src ./src

# Generate Prisma with correct binary target
RUN npx prisma generate

RUN npm run build

FROM node:20-alpine AS runner

WORKDIR /app

# Install runtime dependencies
RUN apk add --no-cache netcat-openbsd openssl3 bash

ENV NODE_ENV=production
# Don't set PRISMA_QUERY_ENGINE_LIBRARY - let Prisma handle it

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma

COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh

RUN mkdir -p uploads

EXPOSE 5001

ENTRYPOINT ["/bin/bash", "./docker-entrypoint.sh"]
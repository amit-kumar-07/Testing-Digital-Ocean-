# ── Stage 1: Install & Build ────────────────────────────────
FROM node:20-slim AS builder

RUN apt-get update -qq && apt-get install -y -qq openssl ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy root workspace files
COPY package.json package-lock.json ./
COPY tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/

# Install ALL deps (including devDeps for building)
RUN npm ci

# Copy source code
COPY packages/shared/ packages/shared/
COPY apps/api/ apps/api/

# Build shared package first, then API
RUN npm run build:shared
RUN cd apps/api && npx prisma generate
RUN npm run build:api

# ── Stage 2: Production Image ──────────────────────────────
FROM node:20-slim AS runner

RUN apt-get update -qq && apt-get install -y -qq openssl ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy root workspace files
COPY package.json package-lock.json ./
COPY tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/

# Install production deps only
RUN npm ci --omit=dev

# Copy built output from builder
COPY --from=builder /app/packages/shared/dist packages/shared/dist
COPY --from=builder /app/packages/shared/package.json packages/shared/package.json
COPY --from=builder /app/apps/api/dist apps/api/dist
COPY --from=builder /app/apps/api/prisma apps/api/prisma
COPY --from=builder /app/node_modules/.prisma node_modules/.prisma

# Create uploads directory
RUN mkdir -p /app/uploads

EXPOSE 3000

# Run migrations then start (with retry for DB connectivity)
CMD ["sh", "-c", "for i in 1 2 3 4 5; do cd /app/apps/api && npx prisma migrate deploy && break || echo \"Retry $i...\" && sleep 5; done && cd /app && node apps/api/dist/apps/api/src/main.js"]

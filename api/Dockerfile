# The build context is the REPOSITORY ROOT, not api/. The api package belongs
# to a pnpm workspace and installs from the workspace lockfile at the root.
#
#   docker build -f api/Dockerfile .
#
# Railway: leave the service Root Directory empty and set
# RAILWAY_DOCKERFILE_PATH=/api/Dockerfile.

# Build stage
FROM node:20-alpine AS builder

# Same pnpm version as the "packageManager" field of the root package.json
RUN npm install -g pnpm@10.33.0

WORKDIR /app

# Install only what the api needs, from the workspace lockfile
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY api/package.json ./api/
RUN pnpm install --frozen-lockfile --filter api...

# Copy source code and build
COPY api ./api
RUN pnpm --filter api build

# Production stage
FROM node:20-alpine

# Install pnpm and netcat for health checks
RUN npm install -g pnpm@10.33.0 && apk add --no-cache netcat-openbsd

WORKDIR /app

# Install all dependencies (including dev dependencies for migrations)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY api/package.json ./api/
RUN pnpm install --frozen-lockfile --filter api...

WORKDIR /app/api

# Copy built application from builder stage
COPY --from=builder /app/api/dist ./dist

# Copy source files (needed for TypeORM migrations with ts-node)
COPY --from=builder /app/api/src ./src
COPY --from=builder /app/api/tsconfig.json ./tsconfig.json

# Copy entrypoint script. The sed strips CRLF line endings that a Windows
# checkout can leave in the file, which would break the shebang.
COPY api/docker-entrypoint.sh /usr/local/bin/
RUN sed -i 's/\r$//' /usr/local/bin/docker-entrypoint.sh \
    && chmod +x /usr/local/bin/docker-entrypoint.sh

# Expose the application port (Railway injects PORT and the app listens on it)
EXPOSE 3000

# Use entrypoint script
ENTRYPOINT ["docker-entrypoint.sh"]

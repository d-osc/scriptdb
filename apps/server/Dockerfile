# Multi-platform build environment for ScriptDB Server
FROM oven/bun:1.3 AS builder

# Install dependencies for building
RUN apt-get update && apt-get install -y \
    ca-certificates \
    curl \
    unzip \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy root package files
COPY package.json bun.lock* ./

# Copy all workspace packages
COPY apps/server ./apps/server
COPY packages/cli ./packages/cli
COPY packages/server ./packages/server
COPY packages/client ./packages/client
COPY packages/vm ./packages/vm
COPY packages/storage ./packages/storage
COPY packages/system-modules ./packages/system-modules

# Install all dependencies at root level
RUN bun install

# Build all packages
RUN bun run build

# Build binaries
WORKDIR /app/apps/server
RUN bun run build:binary

# Output stage - copy binaries to /output
FROM scratch AS export
COPY --from=builder /app/apps/server/dist/scriptdb-* /

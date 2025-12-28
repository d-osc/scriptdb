# Multi-platform build environment for ScriptDB Server
FROM oven/bun:1.3 AS builder

# Install dependencies
RUN apt-get update && apt-get install -y \
    ca-certificates \
    curl \
    unzip \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package files
COPY package.json bun.lock* ./
COPY apps/server ./apps/server
COPY packages/cli ./packages/cli
COPY packages/server ./packages/server
COPY packages/client ./packages/client
COPY packages/dmr ./packages/dmr
COPY packages/pmr ./packages/pmr
COPY packages/vm ./packages/vm
COPY packages/storage ./packages/storage
COPY packages/system-modules ./packages/system-modules

# Install all dependencies
WORKDIR /app/apps/server
RUN bun install

# Build TypeScript
RUN cd ../.. && bun run build

# Create output directory
RUN mkdir -p /output

# The actual compilation will be done by the build script
# This Dockerfile sets up the environment

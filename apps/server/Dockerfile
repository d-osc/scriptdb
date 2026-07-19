# ScriptDB app image — inherits production deps from scriptdb-base and layers
# source + built artifacts on top. Rebuild this image whenever source changes;
# only rebuild the base when package.json/bun.lock change.
#
# Build with:
#   docker build \
#     --build-arg BASE_IMAGE=${HARBOR_HOST}/${HARBOR_PROJECT}/scriptdb-base:latest \
#     -t ${HARBOR_HOST}/${HARBOR_PROJECT}/scriptdb:latest \
#     -f apps/server/Dockerfile .

# Global ARG — must be declared before any FROM so the value is in scope for
# the runtime stage's FROM line.
ARG BASE_IMAGE=scriptdb-base:latest

FROM oven/bun:1.3-alpine AS builder
RUN apk add --no-cache ca-certificates curl unzip

WORKDIR /app

COPY package.json bun.lock* ./
COPY apps/server ./apps/server
COPY packages/cli ./packages/cli
COPY packages/server ./packages/server
COPY packages/client ./packages/client
COPY packages/browser-client ./packages/browser-client
COPY packages/vm ./packages/vm
COPY packages/storage ./packages/storage
COPY packages/system-modules ./packages/system-modules

# Full install (with devDeps) so the build step has tsup/typescript available.
RUN bun install
RUN bun run build

# App stage: production deps come from the base image.
# BASE_IMAGE is the global ARG declared at the top of this Dockerfile.
FROM ${BASE_IMAGE}

WORKDIR /app

# Refresh package manifests (cheap layer; invalidates when versions change).
COPY package.json bun.lock* ./
COPY apps/server/package.json ./apps/server/package.json
COPY packages/cli/package.json ./packages/cli/package.json
COPY packages/server/package.json ./packages/server/package.json
COPY packages/client/package.json ./packages/client/package.json
COPY packages/browser-client/package.json ./packages/browser-client/package.json
COPY packages/vm/package.json ./packages/vm/package.json
COPY packages/storage/package.json ./packages/storage/package.json
COPY packages/system-modules/package.json ./packages/system-modules/package.json

# Built dist for transitive workspace deps (resolved via "main": "./dist/index.js").
COPY --from=builder /app/packages/cli/dist ./packages/cli/dist
COPY --from=builder /app/packages/server/dist ./packages/server/dist
COPY --from=builder /app/packages/client/dist ./packages/client/dist
COPY --from=builder /app/packages/browser-client/dist ./packages/browser-client/dist
COPY --from=builder /app/packages/vm/dist ./packages/vm/dist
COPY --from=builder /app/packages/storage/dist ./packages/storage/dist
COPY --from=builder /app/packages/system-modules/dist ./packages/system-modules/dist

# packages/server/src is imported directly by apps/server/src/runtime.ts.
# packages/client/src is imported by packages/server/src/wsProxy.ts.
COPY --from=builder /app/packages/server/src ./packages/server/src
COPY --from=builder /app/packages/client/src ./packages/client/src

# Server entry point + helpers.
COPY --from=builder /app/apps/server/src ./apps/server/src

EXPOSE 9343 9344 9345
CMD ["bun", "apps/server/src/runtime.ts"]

# ScriptDB app image — inherits production deps from scriptdb-base and layers
# source + built artifacts on top. Rebuild this image whenever source changes;
# only rebuild the base when package.json/bun.lock change.
#
# To add a new variant (e.g. scriptdb-pro): copy this Dockerfile, change the
# source paths or add COPY lines for pro-only packages, set a different image
# tag in the build command. The base image is shared so disk + build time
# stay small.
#
# Build with:
#   docker build \
#     --build-arg BASE_IMAGE=${HARBOR_HOST}/${HARBOR_PROJECT}/scriptdb-base:latest \
#     -t ${HARBOR_HOST}/${HARBOR_PROJECT}/scriptdb:latest \
#     -f apps/server/Dockerfile .

# Global ARG — must be declared before any FROM so the value is in scope for
# the runtime stage's FROM line.
ARG BASE_IMAGE=scriptdb-base:latest

# Stage 1: build — needs devDeps (tsup, typescript) to compile workspace packages.
FROM oven/bun:1.3-alpine AS builder
RUN apk add --no-cache ca-certificates curl unzip

WORKDIR /app

COPY package.json bun.lock* ./
COPY apps/server ./apps/server
COPY packages/server ./packages/server
COPY packages/client ./packages/client
COPY packages/vm ./packages/vm
COPY packages/storage ./packages/storage
COPY packages/system-modules ./packages/system-modules

# Slim the root package.json to match the base image — only declare the
# workspace pattern, drop the cli/browser-client/elit/simple-git entries
# the monorepo's root carries. Without this, bun install would fail because
# it can't find packages/cli or packages/browser-client. Keep build-time
# devDeps (tsup/typescript) so the per-package build scripts work.
RUN cat > package.json <<'EOF'
{
  "name": "script-db-server-image",
  "private": true,
  "workspaces": ["packages/*", "apps/*"],
  "devDependencies": {
    "tsup": "^8.5.1",
    "typescript": "^5.0.0"
  }
}
EOF

# Full install (with devDeps) so the build step has tsup/typescript available.
RUN bun install

# Build only the packages the server runtime needs (skip cli/browser-client
# which aren't part of this image). Order matters — build leaf deps first.
RUN cd packages/vm && bun run build \
 && cd ../storage && bun run build \
 && cd ../system-modules && bun run build \
 && cd ../client && bun run build \
 && cd ../server && bun run build

# Stage 2: runtime — production deps come from the base image (no install here).
# BASE_IMAGE is the global ARG declared at the top of this Dockerfile.
FROM ${BASE_IMAGE}

WORKDIR /app

# Refresh package manifests (cheap layer; invalidates when versions change).
COPY package.json bun.lock* ./
COPY apps/server/package.json ./apps/server/package.json
COPY packages/server/package.json ./packages/server/package.json
COPY packages/client/package.json ./packages/client/package.json
COPY packages/vm/package.json ./packages/vm/package.json
COPY packages/storage/package.json ./packages/storage/package.json
COPY packages/system-modules/package.json ./packages/system-modules/package.json

# Built dist for transitive workspace deps (resolved via "main": "./dist/index.js").
COPY --from=builder /app/packages/server/dist ./packages/server/dist
COPY --from=builder /app/packages/client/dist ./packages/client/dist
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

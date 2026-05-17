FROM node:24-alpine AS base

RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./

COPY lib/db/package.json                  lib/db/
COPY lib/api-spec/package.json            lib/api-spec/
COPY lib/api-zod/package.json             lib/api-zod/
COPY lib/api-client-react/package.json    lib/api-client-react/
COPY artifacts/api-server/package.json    artifacts/api-server/
COPY artifacts/brillo/package.json        artifacts/brillo/
COPY artifacts/mockup-sandbox/package.json artifacts/mockup-sandbox/
COPY scripts/package.json                 scripts/

RUN pnpm install --frozen-lockfile


FROM base AS api

WORKDIR /app

CMD ["pnpm", "--filter", "@workspace/api-server", "run", "dev"]


FROM base AS web

WORKDIR /app

CMD ["pnpm", "--filter", "@workspace/brillo", "run", "dev"]

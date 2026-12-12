FROM node:26-alpine AS base

RUN npm install --global pnpm@11.25.0
RUN apk add --no-cache git

WORKDIR /app

# Manifests only, so the install layer below is reused until a dependency changes.
FROM base AS manifests
COPY . .
RUN mkdir /manifests && \
    find . -name package.json -not -path "*/node_modules/*" | tar cf - -T - pnpm-lock.yaml pnpm-workspace.yaml scripts | tar xf - -C /manifests

FROM base
COPY --from=manifests /manifests ./
RUN pnpm install --frozen-lockfile

COPY . .

ARG DATABASE_URL
ENV DATABASE_URL=$DATABASE_URL

RUN pnpm --filter @nowly/api build

CMD ["sh", "-c", "pnpm --filter @nowly/database migrate && cd /app/apps/api && exec node dist/index.js"]

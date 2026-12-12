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

ARG NEXT_PUBLIC_DOCS_BASE_PATH=
ARG NEXT_PUBLIC_DOCS_BASE_URL=https://docs.nowly.me

ENV NEXT_PUBLIC_DOCS_BASE_PATH=$NEXT_PUBLIC_DOCS_BASE_PATH \
    NEXT_PUBLIC_DOCS_BASE_URL=$NEXT_PUBLIC_DOCS_BASE_URL

# fetch-cache is dropped so a build never prerenders from data fetched by an earlier one.
RUN --mount=type=cache,id=nowly-docs-next,target=/app/apps/docs/.next/cache \
    rm -rf apps/docs/.next/cache/fetch-cache && \
    pnpm --filter @nowly/docs build

CMD ["pnpm", "--filter", "@nowly/docs", "start"]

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

ARG NEXT_PUBLIC_API_BASE_URL=https://api.nowly.me
ARG NEXT_PUBLIC_BASE_URL=https://nowly.me
ARG NEXT_PUBLIC_ACCOUNT_BASE_URL=https://account.nowly.me
ARG NEXT_PUBLIC_DOCS_BASE_URL=https://docs.nowly.me
ARG DOCS_ZONE_URL=
ARG NEXT_PUBLIC_EXTENSION_ID=kmnlnfldimgneaopdihplkebobckcjpf
ARG PRESENCE_API_URL=https://api.nowly.me
ARG NEXT_PUBLIC_ADSENSE_ENABLED=false
ARG NEXT_PUBLIC_ADSENSE_CLIENT_ID=
ARG NEXT_PUBLIC_ADSENSE_LANDING_SLOT=
ARG NEXT_PUBLIC_ADSENSE_GUIDES_SLOT=

ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL \
    NEXT_PUBLIC_BASE_URL=$NEXT_PUBLIC_BASE_URL \
    NEXT_PUBLIC_ACCOUNT_BASE_URL=$NEXT_PUBLIC_ACCOUNT_BASE_URL \
    NEXT_PUBLIC_DOCS_BASE_URL=$NEXT_PUBLIC_DOCS_BASE_URL \
    DOCS_ZONE_URL=$DOCS_ZONE_URL \
    NEXT_PUBLIC_EXTENSION_ID=$NEXT_PUBLIC_EXTENSION_ID \
    PRESENCE_API_URL=$PRESENCE_API_URL \
    PRESENCE_REVALIDATE_SECRET= \
    NEXT_PUBLIC_ADSENSE_ENABLED=$NEXT_PUBLIC_ADSENSE_ENABLED \
    NEXT_PUBLIC_ADSENSE_CLIENT_ID=$NEXT_PUBLIC_ADSENSE_CLIENT_ID \
    NEXT_PUBLIC_ADSENSE_LANDING_SLOT=$NEXT_PUBLIC_ADSENSE_LANDING_SLOT \
    NEXT_PUBLIC_ADSENSE_GUIDES_SLOT=$NEXT_PUBLIC_ADSENSE_GUIDES_SLOT \
    SKIP_ENV_VALIDATION=true \
    NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# fetch-cache is dropped so a build never prerenders from data fetched by an earlier one.
RUN --mount=type=cache,id=nowly-web-next,target=/app/apps/web/.next/cache \
    rm -rf apps/web/.next/cache/fetch-cache && \
    pnpm --filter @nowly/web build

EXPOSE 3000

CMD ["sh", "-c", "pnpm --filter @nowly/web exec next start -H 0.0.0.0 -p ${PORT:-3000}"]

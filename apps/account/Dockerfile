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
ARG NEXT_PUBLIC_SUBMISSION_IMAGES_ORIGIN=https://cdn.nowly.me

ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL \
    NEXT_PUBLIC_BASE_URL=$NEXT_PUBLIC_BASE_URL \
    NEXT_PUBLIC_SUBMISSION_IMAGES_ORIGIN=$NEXT_PUBLIC_SUBMISSION_IMAGES_ORIGIN \
    NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# fetch-cache is dropped so a build never prerenders from data fetched by an earlier one.
RUN --mount=type=cache,id=nowly-account-next,target=/app/apps/account/.next/cache \
    rm -rf apps/account/.next/cache/fetch-cache && \
    pnpm --filter @nowly/account build

EXPOSE 3000

CMD ["sh", "-c", "pnpm --filter @nowly/account exec next start -H 0.0.0.0 -p ${PORT:-3000}"]

# Build stage
FROM node:22-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends fontconfig fonts-inter fonts-jetbrains-mono fonts-dejavu-core && rm -rf /var/lib/apt/lists/* && fc-cache -f
COPY package*.json ./
RUN npm ci

# Declare build-time environment variables
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL
ARG VITE_LISTMONK_URL
ENV VITE_LISTMONK_URL=$VITE_LISTMONK_URL
ARG VITE_LISTMONK_LIST_UUID
ENV VITE_LISTMONK_LIST_UUID=$VITE_LISTMONK_LIST_UUID
ARG VITE_STRIPE_PUBLISHABLE_KEY
ENV VITE_STRIPE_PUBLISHABLE_KEY=$VITE_STRIPE_PUBLISHABLE_KEY
ARG VITE_SENTRY_DSN
ENV VITE_SENTRY_DSN=$VITE_SENTRY_DSN
ARG VITE_SENTRY_ENVIRONMENT=production
ENV VITE_SENTRY_ENVIRONMENT=$VITE_SENTRY_ENVIRONMENT
ARG VITE_SENTRY_RELEASE
ENV VITE_SENTRY_RELEASE=$VITE_SENTRY_RELEASE

COPY . .
RUN --mount=type=secret,id=sentry_auth_token \
    sh -c 'if [ -f /run/secrets/sentry_auth_token ]; then export SENTRY_AUTH_TOKEN="$(cat /run/secrets/sentry_auth_token)"; fi; npm run build && npm prune --omit=dev'

# Caddy binary source
FROM caddy:2-alpine AS caddy-bin

# Production runtime: Caddy (:3000) + Dynamic Node SEO Image Server (:3100)
FROM node:22-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends \
      fontconfig fonts-inter fonts-jetbrains-mono fonts-dejavu-core wget ca-certificates \
    && rm -rf /var/lib/apt/lists/* && fc-cache -f \
    && groupadd -g 10001 -r caddy \
    && useradd -u 10001 -r -g caddy -M -s /sbin/nologin caddy \
    && mkdir -p /data/caddy /config/caddy /srv \
    && chown -R caddy:caddy /data /config

COPY --from=caddy-bin /usr/bin/caddy /usr/bin/caddy
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
COPY --from=build /app/node_modules /app/node_modules
COPY --from=build /app/package.json /app/package.json
COPY --from=build /app/public/assets/seo/seo-template.png /app/public/assets/seo/seo-template.png
COPY --from=build /app/scripts/render-seo-card.mjs /app/scripts/render-seo-card.mjs
COPY --from=build /app/scripts/seo-server.mjs /app/scripts/seo-server.mjs
COPY --from=build /app/scripts/start-storefront.mjs /app/scripts/start-storefront.mjs
# Keeps the pages for crawlers current (scripts/refresh-pages.mjs)
COPY --from=build /app/dist-ssr /app/dist-ssr
COPY --from=build /app/public/llms.txt /app/public/llms-full.txt /app/public/
COPY --from=build /app/scripts/refresh-pages.mjs /app/scripts/generate-static-pages.js /app/scripts/render-pages.mjs /app/scripts/plain-html.mjs /app/scripts/live-blocks.mjs /app/scripts/

ENV PORT=3000 \
    SEO_HOST=127.0.0.1 \
    SEO_PORT=3100 \
    SEO_STATIC_DIR=/srv \
    SEO_ROUTES_PATH=/srv/seo-routes.json \
    SEO_TEMPLATE_PATH=/app/public/assets/seo/seo-template.png \
    INTERNAL_API_URL=http://vaultscope-api:3000/api \
    PAGES_DIR=/data/pages \
    XDG_DATA_HOME=/data \
    XDG_CONFIG_HOME=/config

USER caddy

HEALTHCHECK --interval=30s --timeout=10s --retries=3 --start-period=20s \
    CMD wget --spider -q http://127.0.0.1:3000 && wget --spider -q http://127.0.0.1:3100/health || exit 1

EXPOSE 3000
CMD ["node", "/app/scripts/start-storefront.mjs"]

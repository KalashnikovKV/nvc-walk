# syntax=docker/dockerfile:1.7
# The browser client: the Vite build served by nginx, deployed apart from nvc-service.
# nginx also forwards /api and /t/ to the service (NVC_API_URL), so the session cookie
# stays on one origin, as the Vite dev proxy does.

FROM node:22-bookworm-slim AS build
WORKDIR /web
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Runs as the nginx user, not root, so it listens on 8080.
FROM nginxinc/nginx-unprivileged:1.30-alpine
COPY deploy/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY deploy/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /web/dist /usr/share/nginx/html
# The entrypoint puts the container's DNS servers in NGINX_LOCAL_RESOLVERS (nginx.conf.template).
ENV NVC_API_URL=http://api:8000 \
    NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1 \
    NVC_TRUSTED_PROXY=127.0.0.1/32
EXPOSE 8080

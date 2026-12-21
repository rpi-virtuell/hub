# syntax=docker/dockerfile:1
#
# Vorschau hub.rpi-virtuell.net (WebAppDeployment, Hetzner): ein eigenes Containerfile hat Vorrang
# vor dem Template app-static, das die Repo-Wurzel ohne Build ausliefert. Hier: bauen, nur build/
# ausliefern, jede Adresse ohne Datei mit index.html beantworten (docs/betrieb.md, „Build“).

FROM node:24-alpine AS bau
WORKDIR /app
RUN npm install -g pnpm@12.9.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY patches patches
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM caddy:2-alpine
# Die Willkommensseite des Images darf nicht stehen bleiben
RUN rm -rf /usr/share/caddy/*
COPY --from=bau /app/build /usr/share/caddy
RUN printf '%s\n' \
    ':80 {' \
    '	root * /usr/share/caddy' \
    '	try_files {path} /index.html' \
    '	file_server' \
    '}' > /etc/caddy/Caddyfile

# Build the static web files once on the runner, even for multiple target platforms.
FROM --platform=$BUILDPLATFORM node:22.23.5-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm test && npm run build

FROM nginx/nginx-unprivileged:1.31.7-alpine3.24-slim
LABEL org.opencontainers.image.source="https://github.com/michalmedvecky/milionkocek"
COPY k8s/nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/dist/ /srv/game/
COPY docs/LICENSES.md /usr/share/licenses/milionkocek/LICENSES.md
USER 101:101
EXPOSE 8080
ENTRYPOINT ["nginx", "-g", "daemon off;"]

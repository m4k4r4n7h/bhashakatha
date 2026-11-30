# syntax=docker/dockerfile:1
#
# BhashaKatha — production image
#
# Stage 1 compiles the React/Vite app to static files. Stage 2 ships only the
# static bundle plus the zero-dependency Node server that serves it (and the
# optional /api/control sync endpoints) on port 3000.
#
# No API key or secret is required to build or run this image.

# ─────────────────────────── build stage ───────────────────────────
FROM node:20-alpine AS build
WORKDIR /app

# Install from the lockfile so builds are reproducible.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# Copy only the files the web build needs.
COPY tsconfig.json vite.config.ts index.html ./
COPY src ./src

# Optional build-time values baked into the static bundle.
# Empty defaults keep the app fully offline and key-free.
ARG VITE_LLM_PROVIDER=openai
ARG VITE_LLM_ENDPOINT=https://api.openai.com/v1
ARG VITE_LLM_MODEL=gpt-4o-mini
ARG VITE_LLM_API_KEY=
ARG VITE_CONTROL_ENDPOINT=
ENV VITE_LLM_PROVIDER=$VITE_LLM_PROVIDER \
    VITE_LLM_ENDPOINT=$VITE_LLM_ENDPOINT \
    VITE_LLM_MODEL=$VITE_LLM_MODEL \
    VITE_LLM_API_KEY=$VITE_LLM_API_KEY \
    VITE_CONTROL_ENDPOINT=$VITE_CONTROL_ENDPOINT

RUN npm run build

# ────────────────────────── runtime stage ──────────────────────────
FROM node:20-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production \
    PORT=3000 \
    CONTROL_STATE_PATH=/data/control-state.json

# Static bundle + the zero-dependency Node server.
COPY --from=build /app/dist ./dist
COPY server ./server

# Control data (users, groups, chat, logs) is written here.
RUN mkdir -p /data
VOLUME ["/data"]

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server/index.mjs"]

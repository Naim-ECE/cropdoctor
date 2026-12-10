# syntax=docker/dockerfile:1
# Portable build for Render, Fly.io, Railway or any Docker host.
#   docker build -t cropdoctor --build-arg NEXT_PUBLIC_SHIPORDIE_TRACKER_SRC=... .
#   docker run --env-file .env -p 3000:3000 cropdoctor
FROM node:22-slim AS base
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS build
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi
COPY . .
# NEXT_PUBLIC_* values are baked in at build time.
ARG NEXT_PUBLIC_APP_NAME
ARG NEXT_PUBLIC_SHIPORDIE_TRACKER_SRC
ARG NEXT_PUBLIC_SHIPORDIE_TRACKER_ATTRS
ENV NEXT_PUBLIC_APP_NAME=$NEXT_PUBLIC_APP_NAME \
    NEXT_PUBLIC_SHIPORDIE_TRACKER_SRC=$NEXT_PUBLIC_SHIPORDIE_TRACKER_SRC \
    NEXT_PUBLIC_SHIPORDIE_TRACKER_ATTRS=$NEXT_PUBLIC_SHIPORDIE_TRACKER_ATTRS \
    NEXT_OUTPUT=standalone NEXT_TELEMETRY_DISABLED=1
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build DIRECT_URL=postgresql://build:build@localhost:5432/build npm run build

FROM base AS runtime
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/node_modules/prisma ./node_modules/prisma
COPY --from=build /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
USER node
EXPOSE 3000
# Apply migrations, then start. (Render: set the start command to this CMD or use the image as is.)
CMD ["sh", "-c", "node node_modules/prisma/build/index.js migrate deploy && node server.js"]

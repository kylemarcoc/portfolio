FROM node:22-bookworm-slim AS build

WORKDIR /workspace
COPY . .
RUN npm ci
RUN npm run build:sanitiser

FROM node:22-bookworm-slim AS runtime

ENV NODE_ENV=production
ENV SANITISER_DATA_DIR=/data
ENV PORT=3000
ENV NEXT_TELEMETRY_DISABLED=1

RUN apt-get update \
    && apt-get install -y --no-install-recommends fontconfig fonts-liberation \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /workspace
COPY --from=build /workspace/node_modules ./node_modules
COPY --from=build --chown=node:node /workspace/apps/sanitiser ./apps/sanitiser
COPY --from=build /workspace/packages/ui ./packages/ui
RUN mkdir /data && chown node:node /data

USER node
WORKDIR /workspace/apps/sanitiser
EXPOSE 3000
CMD ["node", "../../node_modules/next/dist/bin/next", "start"]

# Vaani Scholar — self-contained Node server. No secrets needed: without
# LOVABLE_API_KEY the app runs in clearly labelled "Demo mode · not AI".
FROM oven/bun:1 AS build
WORKDIR /app
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile
COPY . .
# Build a plain Node server instead of the default Cloudflare Worker bundle.
ENV NITRO_PRESET=node-server
RUN bun run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=build /app/.output ./.output
EXPOSE 3000
USER node
CMD ["node", ".output/server/index.mjs"]

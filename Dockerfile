# ---- Builder: compila SPA (Vite) + servidor (tsc) ----
FROM node:22-alpine AS builder
WORKDIR /app

# Toolchain para better-sqlite3 (node-gyp)
RUN apk add --no-cache python3 make g++

COPY package.json ./
COPY package-lock.json* ./
RUN npm install

COPY index.html vite.config.ts tsconfig.json tsconfig.node.json tsconfig.server.json tailwind.config.js postcss.config.js ./
COPY src ./src
COPY public ./public
COPY server ./server
RUN npm run build

# ---- Runner: Express sirve dist/ + /api ----
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Libs runtime + toolchain para re-compilar better-sqlite3 en musl si hace falta
RUN apk add --no-cache python3 make g++

COPY package.json ./
COPY package-lock.json* ./
RUN npm install --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/dist-server ./dist-server

RUN mkdir -p /app/data && chown node:node /app/data
USER node

EXPOSE 5055
CMD ["node", "dist-server/index.js"]

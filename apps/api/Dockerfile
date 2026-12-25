FROM node:24-alpine AS build
WORKDIR /api
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

FROM node:24-alpine
WORKDIR /api
ENV NODE_ENV=production
COPY --from=build /api/package.json ./
COPY --from=build /api/node_modules ./node_modules
COPY --from=build /api/dist ./dist
USER node
CMD ["node", "dist/main.js"]

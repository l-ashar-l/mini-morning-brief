FROM node:24-alpine
WORKDIR /db
COPY package.json package-lock.json ./
RUN npm ci
COPY migrations ./migrations
CMD ["npm", "run", "migrate:up"]

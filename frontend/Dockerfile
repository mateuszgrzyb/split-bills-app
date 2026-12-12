# --- build stage ---
FROM node:24-alpine AS build

WORKDIR /app

# deps first for layer caching
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci

COPY . .

# vite.config.js sets base to /split-bills-app/ for GitHub Pages;
# in the container the app is served from the root instead
ARG BASE_PATH=/
RUN npx vite build --base="${BASE_PATH}"

# --- runtime stage ---
FROM nginx:1.29-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

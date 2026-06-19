# -----------------------------------------------------------------------------
# IMS Vite + React — build static assets, serve with nginx
# -----------------------------------------------------------------------------
# Build-time (bake into JS bundle):
#   VITE_API_URL — base URL for Axios (e.g. https://api.example.com or "")
#
# Runtime: SPA is static; API URL is fixed at build. Rebuild image to change it,
# or add a small runtime config pattern if you need dynamic URLs later.
# -----------------------------------------------------------------------------

FROM node:20-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_API_URL=
ENV VITE_API_URL=${VITE_API_URL}

# Production bundle; devDependencies (Vite) remain available until this step
ENV NODE_ENV=production
RUN npm run build

# -----------------------------------------------------------------------------
FROM nginx:1.27-alpine AS runtime

# Drop default.conf if present; we ship our own server block
RUN rm -f /etc/nginx/conf.d/default.conf

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -qO- http://127.0.0.1/health || exit 1

CMD ["nginx", "-g", "daemon off;"]

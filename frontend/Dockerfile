# ── Stage 1: Build ────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies first (cached layer if package.json unchanged)
COPY package.json package-lock.json ./
RUN npm ci --silent

# Copy source and build
COPY . .

# Accept build arguments for APIM configuration
ARG REACT_APP_API_BASE_URL=https://apim-github-analyzer-niksoni.azure-api.net/api
ARG REACT_APP_APIM_SUBSCRIPTION_KEY

# Set environment variables from build args
ENV REACT_APP_API_BASE_URL=$REACT_APP_API_BASE_URL
ENV REACT_APP_APIM_SUBSCRIPTION_KEY=$REACT_APP_APIM_SUBSCRIPTION_KEY

RUN npm run build

# ── Stage 2: Serve with nginx ──────────────────────────────────────────────────
FROM nginx:1.25-alpine

# Copy built assets
COPY --from=builder /app/build /usr/share/nginx/html

# nginx config for React SPA routing (all paths → index.html)
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

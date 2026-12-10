# ---- Stage 1: install packages ----
# Start from a small official Node image
FROM node:22-alpine AS deps
# Working directory inside the container
WORKDIR /app
# Copy only the package files, so Docker can reuse this layer when only the code changes
COPY package.json package-lock.json* ./
# Install exactly the versions in the lock file
RUN npm ci

# ---- Stage 2: build the app ----
FROM node:22-alpine AS build
WORKDIR /app
# Take the installed packages from stage 1
COPY --from=deps /app/node_modules ./node_modules
# Copy the source code
COPY . .
# Build a production version (output: standalone)
RUN npm run build

# ---- Stage 3: run the app (small and secure image) ----
FROM node:22-alpine AS run
WORKDIR /app
# Run in production mode
ENV NODE_ENV=production
# Listen on all network interfaces so Docker and Kubernetes can reach the app
ENV HOSTNAME=0.0.0.0
# Port the app listens on
ENV PORT=3000
# Default brand. Overridden by Docker Compose or a Kubernetes ConfigMap
ENV BRAND=nordposten
# Copy only the built server and static files, not the source code or dev packages
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
# Run as a normal user, not root (security)
USER node
# Document which port the container uses
EXPOSE 3000
# Start the server
CMD ["node", "server.js"]

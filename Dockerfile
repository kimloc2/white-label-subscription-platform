# ---- Trin 1: installér pakker ----
# Starter fra et lille officielt Node-image
FROM node:22-alpine AS deps
# Arbejdsmappe inde i containeren
WORKDIR /app
# Kopierer kun pakkelisterne, så Docker kan genbruge laget, når koden ændres
COPY package.json package-lock.json* ./
# Installerer præcis de versioner, der står i låsefilen
RUN npm ci

# ---- Trin 2: byg appen ----
FROM node:22-alpine AS build
WORKDIR /app
# Henter de installerede pakker fra trin 1
COPY --from=deps /app/node_modules ./node_modules
# Kopierer kildekoden
COPY . .
# Bygger en produktionsversion (output: standalone)
RUN npm run build

# ---- Trin 3: kør appen (lille og sikkert image) ----
FROM node:22-alpine AS run
WORKDIR /app
# Kører i produktionstilstand
ENV NODE_ENV=production
# Lytter på alle netværkskort, så Docker og Kubernetes kan nå appen
ENV HOSTNAME=0.0.0.0
# Port, som appen lytter på
ENV PORT=3000
# Standard-brand. Overskrives af Docker Compose eller Kubernetes ConfigMap
ENV BRAND=nordposten
# Kopierer kun den færdige server og de statiske filer, ikke kildekode og dev-pakker
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
# Kører som almindelig bruger, ikke root (sikkerhed)
USER node
# Fortæller, hvilken port containeren bruger
EXPOSE 3000
# Starter serveren
CMD ["node", "server.js"]

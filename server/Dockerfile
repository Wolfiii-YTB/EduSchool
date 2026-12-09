FROM node:22-bookworm-slim

WORKDIR /app

# Outils nécessaires pour compiler better-sqlite3 au cas où aucun binaire précompilé n'est disponible
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src

ENV NODE_ENV=production
EXPOSE 5000
CMD ["npm", "start"]

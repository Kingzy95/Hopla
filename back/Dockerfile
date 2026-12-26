# Une seule image pour tous les services : docker-compose.yml choisit lequel démarrer.
FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY back ./back
COPY front ./front
USER node

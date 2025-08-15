# ==== Étape 1: Build ====
# Utilise une image Node.js légère (Alpine) pour la construction
FROM node:20-alpine AS builder

# Définir le répertoire de travail dans le conteneur
WORKDIR /app

# Copier les fichiers de dépendances et les installer
# Cela permet de mettre en cache cette couche si les dépendances ne changent pas
COPY package*.json ./
RUN npm install

# Copier le reste du code de l'application
COPY . .

# Prisma a besoin de son schéma pour générer le client
# Cette étape est cruciale pour que Prisma fonctionne
RUN npx prisma generate

# Construire l'application Next.js pour la production
RUN npm run build

# ==== Étape 2: Production ====
# Partir d'une nouvelle image Node.js Alpine pour garder la taille minimale
FROM node:20-alpine AS runner

WORKDIR /app

# Définir l'environnement sur "production"
ENV NODE_ENV=production

# Copier les fichiers de dépendances
COPY package*.json ./

# Installer UNIQUEMENT les dépendances de production
RUN npm install --omit=dev

# Copier les fichiers nécessaires depuis l'étape de "build"
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/server.js ./server.js
# Copier le client Prisma généré pour qu'il soit disponible en production
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

# Il est recommandé d'inclure les migrations pour pouvoir les lancer depuis le conteneur
COPY --from=builder /app/prisma/migrations ./prisma/migrations

# Exposer le port sur lequel l'application tourne
EXPOSE 3010

# Commande pour démarrer l'application
# Utilise le script "start" de package.json
CMD ["npm", "start"]

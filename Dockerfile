# ==== Étape 1: Build ====
FROM --platform=$BUILDPLATFORM node:20-alpine AS builder

# Installer les dépendances système nécessaires
RUN apk add --no-cache libc6-compat

# Définir le répertoire de travail dans le conteneur
WORKDIR /app

# Copier les fichiers de dépendances
COPY package*.json ./
COPY prisma ./prisma/

# Installer toutes les dépendances (dev + prod) pour le build
RUN npm ci && npm cache clean --force

# Générer le client Prisma
RUN npx prisma generate

# Copier le reste du code
COPY . .

# Construire l'application Next.js avec des variables d'environnement par défaut
ENV VAPID_PUBLIC_KEY="REDACTED_IN_GIT_HISTORYSTORY"
ENV NEXT_PUBLIC_VAPID_PUBLIC_KEY="REDACTED_IN_GIT_HISTORYSTORY"
ENV VAPID_PRIVATE_KEY="REDACTED_IN_GIT_HISTORYSTORY"
ENV VAPID_EMAIL="mailto:fsaidtoumani@gmail.com"
ENV VAPID_SUBJECT="mailto:fsaidtoumani@gmail.com"
ENV NEXTAUTH_SECRET="REDACTED_IN_GIT_HISTORYSTORY"
ENV DATABASE_URL="file:./prisma/dev.db"
ENV WEBAUTHN_ORIGIN="https://chatv2.fsaidtoumani.live"
ENV WEBAUTHN_RP_ID="chatv2.fsaidtoumani.live"
ENV WEBAUTHN_RP_NAME="Chat FhrCreate"


# ==== Étape 2: Production ====
FROM --platform=$TARGETPLATFORM node:20-alpine AS runner

# Installer les dépendances système nécessaires
RUN apk add --no-cache libc6-compat

# Définir le répertoire de travail dans le conteneur
WORKDIR /app

# Créer un utilisateur non-root pour la sécurité
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Définir l'environnement (mais en mode dev pour éviter les problèmes de ressources)
ENV NODE_ENV=development
ENV PORT=3010

# Copier les fichiers de dépendances
COPY package*.json ./

# Installer toutes les dépendances (dev + prod) pour le mode développement
RUN npm ci && npm cache clean --force

# Copier tous les fichiers depuis l'étape de build
COPY --from=builder --chown=nextjs:nodejs /app ./

# Donner les permissions d'écriture à l'utilisateur nextjs
RUN chown -R nextjs:nodejs /app && \
    chmod -R 755 /app

# Changer vers l'utilisateur non-root
USER nextjs

# Exposer le port
EXPOSE 3010

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3010/api/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

# Commande de démarrage en mode développement (comme Dockerfile.dev)
CMD ["npm", "run", "dev:full"]

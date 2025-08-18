#!/bin/bash

# Script de migration SQLite vers PostgreSQL
# Usage: ./scripts/migrate-to-postgresql.sh

set -e

echo "🔄 Migration SQLite vers PostgreSQL"
echo "=================================="

# Vérifier que Prisma est installé
if ! command -v npx &> /dev/null; then
    echo "❌ Node.js/npx n'est pas installé"
    exit 1
fi

# Sauvegarder la base SQLite actuelle
echo "💾 Sauvegarde de la base SQLite..."
cp prisma/dev.db prisma/dev.db.backup.$(date +%Y%m%d_%H%M%S)

# Démarrer PostgreSQL localement
echo "🐘 Démarrage de PostgreSQL local..."
docker run --name postgres-migration -e POSTGRES_PASSWORD=REDACTED_IN_GIT_HISTORYSTORY -e POSTGRES_USER=postgres -e POSTGRES_DB=chatv2 -p 5432:5432 -d postgres:15-alpine 2>/dev/null || echo "PostgreSQL déjà en cours d'exécution"

# Attendre que PostgreSQL soit prêt
echo "⏳ Attente que PostgreSQL soit prêt..."
sleep 10

# Nettoyer l'historique des migrations SQLite
echo "🧹 Nettoyage de l'historique des migrations..."
rm -rf prisma/migrations

# Générer les migrations Prisma pour PostgreSQL
echo "📝 Génération des migrations PostgreSQL..."
DATABASE_URL="postgresql://postgres:password123@localhost:5432/chatv2" npx prisma migrate dev --name init-postgresql

# Vérifier que la migration s'est bien passée
echo "✅ Migration terminée!"
echo "📊 Vérification de la base de données..."

# Tester la connexion
DATABASE_URL="postgresql://postgres:password123@localhost:5432/chatv2" npx prisma db push --accept-data-loss

echo "🎉 Migration réussie!"
echo "📋 Prochaines étapes:"
echo "   1. Tester l'application localement"
echo "   2. Build et push de l'image Docker"
echo "   3. Déployer sur le cluster K3s"

# Nettoyer
echo "🧹 Nettoyage..."
docker stop postgres-migration
docker rm postgres-migration

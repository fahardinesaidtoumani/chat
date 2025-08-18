#!/bin/bash

# Script de vérification et préparation de la base de données
# Usage: ./scripts/check-db.sh

set -e

echo "🔍 Vérification de la base de données locale"
echo "============================================"

# Vérifier si la base existe
if [ -f "prisma/dev.db" ]; then
    echo "✅ Base de données trouvée: prisma/dev.db"
    echo "📊 Taille: $(ls -lh prisma/dev.db | awk '{print $5}')"
    echo "📅 Dernière modification: $(ls -l prisma/dev.db | awk '{print $6, $7, $8}')"
else
    echo "❌ Base de données non trouvée: prisma/dev.db"
    echo ""
    echo "🔧 Options pour créer la base:"
    echo "1. Exécuter les migrations Prisma:"
    echo "   npx prisma migrate dev"
    echo ""
    echo "2. Générer la base depuis le schéma:"
    echo "   npx prisma db push"
    echo ""
    echo "3. Créer une base vide:"
    echo "   npx prisma db push --force-reset"
    echo ""
    read -p "Voulez-vous créer la base maintenant ? (y/n): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "🔧 Création de la base de données..."
        npx prisma db push
        echo "✅ Base de données créée !"
    else
        echo "❌ Base de données non créée. Veuillez la créer manuellement."
        exit 1
    fi
fi

echo ""
echo "🔍 Vérification de la configuration DATABASE_URL..."
if grep -q "file:./db.sqlite" k8s/secret-fixed.yaml; then
    echo "✅ Configuration DATABASE_URL correcte dans le secret Kubernetes"
else
    echo "❌ Configuration DATABASE_URL incorrecte dans le secret Kubernetes"
    echo "   Attendu: file:./db.sqlite"
fi

echo ""
echo "📋 Prochaines étapes:"
echo "1. Exécuter le transfert: ./scripts/transfer-db.sh"
echo "2. Vérifier les pods: kubectl get pods -n chat-v2"
echo "3. Tester l'API: curl http://localhost:3010/api/health"

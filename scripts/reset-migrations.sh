#!/bin/bash

# Script pour réinitialiser les migrations Prisma pour SQLite
# Usage: ./scripts/reset-migrations.sh

set -e

NAMESPACE="chat-v2"

echo "🔄 Réinitialisation des migrations Prisma pour SQLite"
echo "====================================================="

# Récupérer la liste des pods
PODS=$(kubectl get pods -n $NAMESPACE -l app=chat-v2 --no-headers -o custom-columns=":metadata.name")

if [ -z "$PODS" ]; then
    echo "❌ Aucun pod trouvé dans le namespace $NAMESPACE"
    exit 1
fi

# Réinitialiser les migrations dans chaque pod
echo "📤 Réinitialisation des migrations..."
for pod in $PODS; do
    if kubectl get pod $pod -n $NAMESPACE | grep -q "Running"; then
        echo "  → Réinitialisation dans $pod..."
        
        # Vérifier que la base existe
        if kubectl exec -n $NAMESPACE $pod -- test -f /app/prisma/db.sqlite; then
            echo "    ✅ Base de données trouvée"
            
            # Supprimer le fichier migration_lock.toml s'il existe
            kubectl exec -n $NAMESPACE $pod -- rm -f /app/prisma/migrations/migration_lock.toml 2>/dev/null || true
            echo "    ✅ Fichier migration_lock.toml supprimé"
            
            # Appliquer le schéma directement (sans migrations)
            kubectl exec -n $NAMESPACE $pod -- npx prisma db push --force-reset
            echo "    ✅ Schéma appliqué avec succès"
            
        else
            echo "    ❌ Base de données non trouvée"
        fi
    else
        echo "  ⚠️  Pod $pod pas prêt, ignoré"
    fi
done

echo ""
echo "✅ Réinitialisation terminée !"
echo ""
echo "📋 État des pods:"
kubectl get pods -n $NAMESPACE

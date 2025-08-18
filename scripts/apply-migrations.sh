#!/bin/bash

# Script pour appliquer les migrations Prisma dans les pods
# Usage: ./scripts/apply-migrations.sh

set -e

NAMESPACE="chat-v2"

echo "🔧 Application des migrations Prisma dans les pods"
echo "=================================================="

# Récupérer la liste des pods
PODS=$(kubectl get pods -n $NAMESPACE -l app=chat-v2 --no-headers -o custom-columns=":metadata.name")

if [ -z "$PODS" ]; then
    echo "❌ Aucun pod trouvé dans le namespace $NAMESPACE"
    exit 1
fi

# Appliquer les migrations dans chaque pod
echo "📤 Application des migrations..."
for pod in $PODS; do
    if kubectl get pod $pod -n $NAMESPACE | grep -q "Running"; then
        echo "  → Migration dans $pod..."
        
        # Vérifier la connexion PostgreSQL
        if kubectl exec -n $NAMESPACE $pod -- npx prisma db execute --stdin <<< "SELECT 1;" >/dev/null 2>&1; then
            echo "    ✅ Connexion PostgreSQL établie"
            
            # Appliquer les migrations
            kubectl exec -n $NAMESPACE $pod -- npx prisma migrate deploy
            echo "    ✅ Migrations appliquées"
            
            # Vérifier les tables
            echo "    📋 Tables disponibles:"
            kubectl exec -n $NAMESPACE $pod -- npx prisma db execute --stdin <<< "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';" 2>/dev/null || echo "    ⚠️ Impossible de lister les tables"
            
            # Générer le client Prisma
            kubectl exec -n $NAMESPACE $pod -- npx prisma generate
            echo "    ✅ Client Prisma généré"
            
        else
            echo "    ❌ Impossible de se connecter à PostgreSQL"
        fi
    else
        echo "  ⚠️  Pod $pod pas prêt, ignoré"
    fi
done

echo ""
echo "✅ Migrations terminées !"
echo ""
echo "📋 État des pods:"
kubectl get pods -n $NAMESPACE

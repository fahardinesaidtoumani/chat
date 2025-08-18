#!/bin/bash

# Script de transfert de la base de données vers les pods
# Usage: ./scripts/transfer-db.sh

set -e

NAMESPACE="chat-v2"

echo "🔄 Transfert de la base de données vers les pods"
echo "================================================"

# Vérifier que la base locale existe
if [ ! -f "prisma/dev.db" ]; then
    echo "❌ Base de données locale non trouvée: prisma/dev.db"
    exit 1
fi

echo "📊 Taille de la base locale: $(ls -lh prisma/dev.db | awk '{print $5}')"

# Récupérer la liste des pods
PODS=$(kubectl get pods -n $NAMESPACE -l app=chat-v2 --no-headers -o custom-columns=":metadata.name")

if [ -z "$PODS" ]; then
    echo "❌ Aucun pod trouvé dans le namespace $NAMESPACE"
    exit 1
fi

# Copier la base vers chaque pod
echo "📤 Copie de la base vers les pods..."
for pod in $PODS; do
    if kubectl get pod $pod -n $NAMESPACE | grep -q "Running"; then
        echo "  → Copie vers $pod..."
        kubectl cp prisma/dev.db $NAMESPACE/$pod:/tmp/dev.db
        kubectl exec -n $NAMESPACE $pod -- sh -c "cp /tmp/dev.db /app/prisma/dev.db && chmod 666 /app/prisma/dev.db"
        echo "  ✅ Copie réussie vers $pod"
    else
        echo "  ⚠️  Pod $pod pas prêt, ignoré"
    fi
done

echo ""
echo "✅ Transfert terminé !"
echo "📋 Vérification des pods:"
kubectl get pods -n $NAMESPACE

#!/bin/bash

# Script pour relancer les pods avec toutes les corrections
# Usage: ./scripts/restart-pods.sh

set -e

NAMESPACE="chat-v2"

echo "🚀 Relance des pods avec toutes les corrections"
echo "==============================================="

echo "📋 État actuel des pods :"
kubectl get pods -n $NAMESPACE

echo ""
echo "🔄 Redémarrage du déploiement..."
kubectl rollout restart deployment/chat-v2 -n $NAMESPACE

echo "⏳ Attente du redémarrage..."
kubectl rollout status deployment/chat-v2 -n $NAMESPACE

echo ""
echo "📤 Transfert de la base de données..."
./scripts/transfer-db.sh

echo ""
echo "🔧 Application du schéma Prisma..."
./scripts/reset-migrations.sh

echo ""
echo "✅ Relance terminée !"
echo ""
echo "📋 État final des pods :"
kubectl get pods -n $NAMESPACE

echo ""
echo "🔍 Vérification des logs..."
kubectl logs -n $NAMESPACE -l app=chat-v2 --tail=5

echo ""
echo "🌐 Test de l'API..."
kubectl port-forward -n $NAMESPACE svc/chat-v2 3010:3010 &
PF_PID=$!
sleep 3

if curl -s http://localhost:3010/api/health > /dev/null; then
    echo "✅ API accessible et fonctionnelle"
else
    echo "❌ API inaccessible"
fi

kill $PF_PID 2>/dev/null

echo ""
echo "🎉 Tout est prêt !"
echo "📱 Vous pouvez maintenant tester les notifications push sur votre application."

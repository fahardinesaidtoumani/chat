#!/bin/bash

# Script de test final des notifications push
# Usage: ./scripts/test-notifications-final.sh

set -e

echo "🧪 Test final des notifications push"
echo "===================================="

echo "📋 État des pods :"
kubectl get pods -n chat-v2

echo ""
echo "🔑 Variables VAPID dans les pods :"
POD_NAME=$(kubectl get pods -n chat-v2 -l app=chat-v2 -o jsonpath='{.items[0].metadata.name}')
echo "Pod: $POD_NAME"
kubectl exec -n chat-v2 $POD_NAME -- env | grep -i vapid

echo ""
echo "📝 Logs récents (recherche VAPID) :"
kubectl logs -n chat-v2 $POD_NAME --tail=10 | grep -i vapid

echo ""
echo "🌐 Test de l'API :"
kubectl port-forward -n chat-v2 svc/chat-v2 3010:3010 &
PF_PID=$!
sleep 3

HEALTH_RESPONSE=$(curl -s http://localhost:3010/api/health)
if [ $? -eq 0 ]; then
    echo "✅ API de santé: $HEALTH_RESPONSE"
else
    echo "❌ API de santé inaccessible"
fi

echo ""
echo "🔧 Test de l'endpoint notifications :"
NOTIF_RESPONSE=$(curl -s -X POST http://localhost:3010/api/notifications/subscribe -H "Content-Type: application/json" -d '{"test": true}')
if [ $? -eq 0 ]; then
    echo "✅ Endpoint notifications: $NOTIF_RESPONSE"
else
    echo "❌ Endpoint notifications inaccessible"
fi

kill $PF_PID 2>/dev/null

echo ""
echo "🎉 Test terminé !"
echo ""
echo "📱 Pour tester les notifications push dans le navigateur :"
echo "1. Ouvrez https://chatv2.fsaidtoumani.live"
echo "2. Connectez-vous à votre compte"
echo "3. Allez dans les paramètres de notifications"
echo "4. Cliquez sur 'Activer les notifications push'"
echo "5. Vérifiez qu'il n'y a pas d'erreur VAPID"
echo "6. Testez l'envoi d'un message pour déclencher une notification"
echo ""
echo "🔍 Pour surveiller les logs en temps réel :"
echo "kubectl logs -n chat-v2 -l app=chat-v2 -f"

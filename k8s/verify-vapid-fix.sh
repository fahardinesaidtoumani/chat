#!/bin/bash

echo "✅ Vérification finale des corrections VAPID"
echo "============================================"

# Vérifier l'état des pods
echo "📋 État des pods :"
echo "=================="
kubectl get pods -n chat-v2

echo ""
echo "🔍 Variables d'environnement VAPID :"
echo "===================================="
POD_NAME=$(kubectl get pods -n chat-v2 -l app=chat-v2 -o jsonpath='{.items[0].metadata.name}')
echo "Pod: $POD_NAME"

kubectl exec -n chat-v2 $POD_NAME -- env | grep -i vapid

echo ""
echo "📝 Logs récents (recherche VAPID) :"
echo "==================================="
kubectl logs -n chat-v2 $POD_NAME --tail=10 | grep -i vapid

echo ""
echo "🌐 Test de l'API de santé :"
echo "==========================="
kubectl port-forward -n chat-v2 svc/chat-v2 3010:3010 &
PF_PID=$!
sleep 3

HEALTH_RESPONSE=$(curl -s http://localhost:3010/api/health)
if [ $? -eq 0 ]; then
    echo "✅ API accessible : $HEALTH_RESPONSE"
else
    echo "❌ API inaccessible"
fi

kill $PF_PID 2>/dev/null

echo ""
echo "🔧 Test de l'endpoint de notifications :"
echo "========================================"
kubectl port-forward -n chat-v2 svc/chat-v2 3010:3010 &
PF_PID=$!
sleep 3

NOTIF_RESPONSE=$(curl -s -X POST http://localhost:3010/api/notifications/subscribe -H "Content-Type: application/json" -d '{"test": true}')
if [ $? -eq 0 ]; then
    echo "✅ Endpoint notifications accessible"
else
    echo "❌ Endpoint notifications inaccessible"
fi

kill $PF_PID 2>/dev/null

echo ""
echo "🎉 Vérification terminée !"
echo ""
echo "📱 Prochaines étapes pour tester les notifications :"
echo "1. Ouvrez votre application dans le navigateur"
echo "2. Allez sur https://chatv2.fsaidtoumani.live"
echo "3. Activez les notifications push"
echo "4. Vérifiez que l'abonnement se crée sans erreur"
echo ""
echo "🔍 Pour surveiller les logs en temps réel :"
echo "kubectl logs -n chat-v2 -l app=chat-v2 -f"

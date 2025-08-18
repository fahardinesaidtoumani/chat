#!/bin/bash

echo "🧪 Test des notifications push après correction VAPID..."
echo ""

# Vérifier que les pods sont en cours d'exécution
echo "📋 État des pods :"
echo "=================="
kubectl get pods -n chat-v2

echo ""
echo "🔍 Vérification des variables d'environnement VAPID :"
echo "===================================================="

# Vérifier les variables d'environnement dans un pod
POD_NAME=$(kubectl get pods -n chat-v2 -l app=chat-v2 -o jsonpath='{.items[0].metadata.name}')
echo "Pod: $POD_NAME"

echo ""
echo "🔑 Variables VAPID dans le pod :"
echo "================================"
kubectl exec -n chat-v2 $POD_NAME -- env | grep -i vapid

echo ""
echo "📝 Logs récents pour vérifier la configuration :"
echo "================================================"
kubectl logs -n chat-v2 $POD_NAME --tail=30 | grep -i -E "(vapid|push|notification)"

echo ""
echo "🌐 Test de l'endpoint de santé :"
echo "================================"
kubectl port-forward -n chat-v2 svc/chat-v2 3010:3010 &
PF_PID=$!
sleep 3

curl -s http://localhost:3010/api/health || echo "❌ Impossible de contacter l'API"

kill $PF_PID 2>/dev/null

echo ""
echo "✅ Test terminé !"
echo ""
echo "📱 Pour tester les notifications push :"
echo "1. Ouvrez votre application dans le navigateur"
echo "2. Allez sur la page de test des notifications"
echo "3. Cliquez sur 'Activer les notifications'"
echo "4. Vérifiez que l'abonnement se crée sans erreur"

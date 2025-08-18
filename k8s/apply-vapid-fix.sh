#!/bin/bash

echo "🔧 Application des corrections VAPID pour les notifications push..."

# Appliquer le namespace
echo "📁 Application du namespace..."
kubectl apply -f namespace.yaml

# Appliquer le ConfigMap avec la clé VAPID publique
echo "🗂️ Application du ConfigMap avec NEXT_PUBLIC_VAPID_PUBLIC_KEY..."
kubectl apply -f configmap.yaml

# Appliquer le secret avec les vraies clés VAPID
echo "🔐 Application du secret avec les vraies clés VAPID..."
kubectl apply -f secret-fixed.yaml

# Redémarrer le déploiement pour prendre en compte les nouvelles variables d'environnement
echo "🔄 Redémarrage du déploiement..."
kubectl rollout restart deployment/chat-v2 -n chat-v2

# Attendre que le déploiement soit prêt
echo "⏳ Attente du redémarrage des pods..."
kubectl rollout status deployment/chat-v2 -n chat-v2

echo "✅ Corrections VAPID appliquées avec succès !"
echo ""
echo "📋 Vérification des variables d'environnement :"
echo "=============================================="
kubectl get pods -n chat-v2 -o wide
echo ""
echo "🔍 Logs des pods pour vérifier la configuration VAPID :"
echo "======================================================"
kubectl logs -n chat-v2 -l app=chat-v2 --tail=20 | grep -i vapid

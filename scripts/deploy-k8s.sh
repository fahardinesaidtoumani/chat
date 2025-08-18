#!/bin/bash

# Script de déploiement Kubernetes pour Chat V2
# Usage: ./scripts/deploy-k8s.sh [version]

set -e

# Configuration
NAMESPACE="chat-v2"
VERSION=${1:-"latest"}

echo "🚀 Déploiement de Chat V2 sur K3s"
echo "📦 Version: $VERSION"
echo "🏷️  Namespace: $NAMESPACE"

# Vérifier que kubectl est configuré
if ! kubectl cluster-info > /dev/null 2>&1; then
    echo "❌ Erreur: kubectl n'est pas configuré ou le cluster n'est pas accessible"
    exit 1
fi

# Créer le namespace s'il n'existe pas
echo "📁 Création du namespace..."
kubectl apply -f k8s/namespace.yaml

# Appliquer les ressources Kubernetes
echo "🔧 Application des ressources Kubernetes..."

# ConfigMap et Secrets
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secret.yaml

# Storage
kubectl apply -f k8s/pvc.yaml

# Mettre à jour l'image dans le deployment
echo "🔄 Mise à jour de l'image vers fsaidtoumani/chatv2:$VERSION..."
kubectl set image deployment/chat-v2 chat-v2=fsaidtoumani/chatv2:$VERSION -n $NAMESPACE

# Appliquer le deployment, service et ingress
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl apply -f k8s/ingress.yaml

# Attendre que le déploiement soit prêt
echo "⏳ Attente du déploiement..."
kubectl rollout status deployment/chat-v2 -n $NAMESPACE

# Vérifier les pods
echo "🔍 Vérification des pods..."
kubectl get pods -n $NAMESPACE

# Vérifier les services
echo "🔍 Vérification des services..."
kubectl get svc -n $NAMESPACE

# Vérifier l'ingress
echo "🔍 Vérification de l'ingress..."
kubectl get ingress -n $NAMESPACE

echo "✅ Déploiement terminé!"
echo "🌐 Application accessible sur: https://chatv2.fsaidtoumani.live"

# Afficher les logs du dernier pod
echo ""
echo "📋 Logs du dernier pod:"
kubectl logs -f deployment/chat-v2 -n $NAMESPACE --tail=50

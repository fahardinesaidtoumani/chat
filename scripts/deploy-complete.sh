#!/bin/bash

# Script de déploiement complet pour Chat V2 avec PostgreSQL
# Usage: ./scripts/deploy-complete.sh [version]

set -e

VERSION=${1:-latest}
NAMESPACE="chat-v2"

echo "🚀 Déploiement complet Chat V2 avec PostgreSQL"
echo "📦 Version: $VERSION"
echo "🏗️  Namespace: $NAMESPACE"

# Vérifier que kubectl est disponible
if ! command -v kubectl &> /dev/null; then
    echo "❌ kubectl n'est pas installé"
    exit 1
fi

# Vérifier la connexion au cluster
if ! kubectl cluster-info &> /dev/null; then
    echo "❌ Impossible de se connecter au cluster K3s"
    exit 1
fi

echo "✅ Connexion au cluster établie"

# 0. Vérifier le stockage NFS (optionnel - se fait sur le cluster)
echo "🔍 Vérification du stockage NFS..."
echo "ℹ️  Le montage NFS se fait sur le cluster K3s, pas sur cette machine"

# 1. Créer le namespace
echo "📁 Création du namespace..."
kubectl apply -f k8s/namespace.yaml

# 2. Déployer PostgreSQL
echo "🐘 Déploiement de PostgreSQL..."
kubectl apply -f k8s/postgresql.yaml

# Attendre que PostgreSQL soit prêt
echo "⏳ Attente que PostgreSQL soit prêt..."
kubectl wait --for=condition=ready pod -l app=postgres -n $NAMESPACE --timeout=300s

# 3. Appliquer les secrets et configs
echo "🔐 Application des secrets..."
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/configmap.yaml

# 4. Déployer l'application
echo "📱 Déploiement de l'application..."
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml

# 5. Configurer l'ingress
echo "🌐 Configuration de l'ingress..."
kubectl apply -f k8s/ingress.yaml

# Attendre que l'application soit prête
echo "⏳ Attente que l'application soit prête..."
kubectl wait --for=condition=ready pod -l app=chat-v2 -n $NAMESPACE --timeout=300s

# 6. Vérification finale
echo "🔍 Vérification du déploiement..."
echo ""
echo "📊 État des pods:"
kubectl get pods -n $NAMESPACE

echo ""
echo "🌐 Services:"
kubectl get svc -n $NAMESPACE

echo ""
echo "🔗 Ingress:"
kubectl get ingress -n $NAMESPACE

echo ""
echo "✅ Déploiement terminé avec succès!"
echo "🌍 Application accessible via l'ingress configuré"
echo "📋 Commandes utiles:"
echo "   Logs: kubectl logs -f deployment/chat-v2 -n $NAMESPACE"
echo "   Port-forward: kubectl port-forward svc/chat-v2-service 3010:80 -n $NAMESPACE"

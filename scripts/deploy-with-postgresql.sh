#!/bin/bash

# Script de déploiement complet avec PostgreSQL
# Usage: ./scripts/deploy-with-postgresql.sh [version]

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

# 1. Nettoyer l'ancien déploiement
echo "🧹 Nettoyage de l'ancien déploiement..."
kubectl delete namespace chat-v2 --ignore-not-found
kubectl delete pv postgres-pv chat-v2-nfs-pv --ignore-not-found

# 2. Créer le namespace
echo "📁 Création du namespace..."
kubectl apply -f k8s/namespace.yaml

# 3. Déployer PostgreSQL
echo "🐘 Déploiement de PostgreSQL..."
kubectl apply -f k8s/postgresql.yaml

# Attendre que PostgreSQL soit prêt
echo "⏳ Attente que PostgreSQL soit prêt..."
kubectl wait --for=condition=ready pod -l app=postgres -n $NAMESPACE --timeout=300s

# 4. Appliquer les secrets et configs
echo "🔐 Application des secrets..."
kubectl apply -f k8s/secret-fixed.yaml
kubectl apply -f k8s/configmap.yaml

# 5. Déployer l'application
echo "📱 Déploiement de l'application..."
kubectl apply -f k8s/deployment-simple.yaml
kubectl apply -f k8s/service.yaml

# 6. Configurer l'ingress
echo "🌐 Configuration de l'ingress..."
kubectl apply -f k8s/ingress.yaml

# Attendre que l'application soit prête
echo "⏳ Attente que l'application soit prête..."
kubectl wait --for=condition=ready pod -l app=chat-v2 -n $NAMESPACE --timeout=300s

# 7. Vérification finale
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

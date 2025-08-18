#!/bin/bash

# Script de déploiement rapide pour Chat V2
# Usage: ./scripts/quick-deploy.sh [version]

set -e

# Configuration
DOCKER_REGISTRY="fsaidtoumani"
IMAGE_NAME="chatv2"
DEFAULT_VERSION="latest"
NAMESPACE="chat-v2"
VERSION=${1:-$DEFAULT_VERSION}

echo "🚀 Déploiement rapide de Chat V2"
echo "📦 Version: $VERSION"
echo "🏷️  Namespace: $NAMESPACE"

# ===================================================================
# 1. Génération automatique des clés VAPID
# ===================================================================
echo "🔑 Génération des clés VAPID..."

# Créer le dossier temporaire pour les clés
TEMP_DIR=$(mktemp -d)
VAPID_KEYS_FILE="$TEMP_DIR/vapid-keys.json"

# Générer les clés VAPID
web-push generate-vapid-keys --json > "$VAPID_KEYS_FILE"

# Extraire les clés
VAPID_PUBLIC_KEY=$(jq -r '.publicKey' "$VAPID_KEYS_FILE")
VAPID_PRIVATE_KEY=$(jq -r '.privateKey' "$VAPID_KEYS_FILE")

echo "✅ Clés VAPID générées:"
echo "   Public Key: ${VAPID_PUBLIC_KEY:REDACTED_IN_GIT_HISTORYSTORY"
echo "   Private Key: ${VAPID_PRIVATE_KEY:REDACTED_IN_GIT_HISTORYSTORY"

# ===================================================================
# 2. Mise à jour des secrets avec les clés VAPID
# ===================================================================
echo "🔐 Mise à jour des secrets..."

# Générer un secret NextAuth aléatoire
NEXTAUTH_SECRET=$(openssl rand -base64 32)

# Encoder les secrets en base64 (sans sauts de ligne)
VAPID_PUBLIC_KEY_B64=$(echo -n "$VAPID_PUBLIC_KEY" | tr -d '\n' | base64)
VAPID_PRIVATE_KEY_B64=$(echo -n "$VAPID_PRIVATE_KEY" | tr -d '\n' | base64)
VAPID_EMAIL_B64=$(echo -n "mailto:fsaidtoumani@gmail.com" | base64)
NEXTAUTH_SECRET_B64=$(echo -n "$NEXTAUTH_SECRET" | base64)
DATABASE_URL_B64=$(echo -n "file:/app/prisma/dev.db" | base64)

# Mettre à jour le fichier secret
cat > k8s/secret.yaml <<EOF
apiVersion: v1
kind: Secret
metadata:
  name: chat-v2-secrets
  namespace: chat-v2
type: Opaque
data:
  DATABASE_URL: "$DATABASE_URL_B64"
  NEXTAUTH_SECRET: "$NEXTAUTH_SECRET_B64"
  VAPID_PUBLIC_KEY: "$VAPID_PUBLIC_KEY_B64"
  VAPID_PRIVATE_KEY: "$VAPID_PRIVATE_KEY_B64"
  VAPID_EMAIL: "$VAPID_EMAIL_B64"
EOF

# ===================================================================
# 3. Build et push de l'image Docker
# ===================================================================
echo "🐳 Build et push de l'image Docker..."

# Build de l'image
docker build -t $DOCKER_REGISTRY/$IMAGE_NAME:$VERSION .

# Tag comme latest si ce n'est pas déjà latest
if [ "$VERSION" != "latest" ]; then
    docker tag $DOCKER_REGISTRY/$IMAGE_NAME:$VERSION $DOCKER_REGISTRY/$IMAGE_NAME:latest
fi

# Push de l'image
docker push $DOCKER_REGISTRY/$IMAGE_NAME:$VERSION

if [ "$VERSION" != "latest" ]; then
    docker push $DOCKER_REGISTRY/$IMAGE_NAME:latest
fi

# ===================================================================
# 4. Déploiement Kubernetes
# ===================================================================
echo "🚀 Déploiement sur Kubernetes..."

# Créer le namespace
kubectl apply -f k8s/namespace.yaml --validate=false

# Créer le dossier NFS si nécessaire
echo "📁 Création du dossier NFS..."
ssh root@10.212.209.179 "mkdir -p /mnt/hdd/k3s-storage/chat-v2 && chmod 755 /mnt/hdd/k3s-storage/chat-v2"

# Appliquer les ressources Kubernetes
kubectl apply -f k8s/pv.yaml
kubectl apply -f k8s/pvc.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secret.yaml

# Mettre à jour l'image dans le deployment
kubectl set image deployment/chat-v2 chat-v2=$DOCKER_REGISTRY/$IMAGE_NAME:$VERSION -n $NAMESPACE

# Appliquer le deployment, service et ingress
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl apply -f k8s/ingress.yaml

# Attendre que le déploiement soit prêt
echo "⏳ Attente du déploiement..."
kubectl rollout status deployment/chat-v2 -n $NAMESPACE

# ===================================================================
# 5. Vérification et affichage des informations
# ===================================================================
echo "🔍 Vérification du déploiement..."

# Vérifier les pods
echo "📋 Pods:"
kubectl get pods -n $NAMESPACE

# Vérifier les services
echo "🔌 Services:"
kubectl get svc -n $NAMESPACE

# Vérifier l'ingress
echo "🌐 Ingress:"
kubectl get ingress -n $NAMESPACE

# Nettoyer les fichiers temporaires
rm -rf "$TEMP_DIR"

echo ""
echo "✅ Déploiement terminé avec succès!"
echo "🌐 Application accessible sur:"
echo "   - NodePort: http://<IP_CLUSTER>:30007"
echo "   - Ingress: https://chatv2.fsaidtoumani.live"
echo ""
echo "🔑 Clés VAPID générées et configurées automatiquement"
echo "🐳 Image Docker: $DOCKER_REGISTRY/$IMAGE_NAME:$VERSION"
echo ""
echo "📋 Logs du dernier pod:"
kubectl logs -f deployment/chat-v2 -n $NAMESPACE --tail=50

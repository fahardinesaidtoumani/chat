#!/bin/bash

# Script de build et déploiement avec clés VAPID intégrées
# Usage: ./scripts/build-and-deploy-vapid.sh [version]

set -e

# Configuration
IMAGE_NAME="fsaidtoumani/chatv2"
VERSION=${1:-v1.0.6}

echo "🚀 Build et déploiement avec clés VAPID intégrées"
echo "📦 Image: $IMAGE_NAME:$VERSION"

# Vérifier que Docker est installé
if ! command -v docker &> /dev/null; then
    echo "❌ Docker n'est pas installé"
    exit 1
fi

# Vérifier que kubectl est installé
if ! command -v kubectl &> /dev/null; then
    echo "❌ kubectl n'est pas installé"
    exit 1
fi

echo "🔑 Vérification des clés VAPID dans le Dockerfile..."
if grep -q "NEXT_PUBLIC_VAPID_PUBLIC_KEY" Dockerfile; then
    echo "✅ Clé VAPID publique trouvée dans le Dockerfile"
else
    echo "❌ Clé VAPID publique manquante dans le Dockerfile"
    exit 1
fi

# Créer et utiliser un nouveau builder si nécessaire
if ! docker buildx inspect multiarch-builder &> /dev/null; then
    echo "🔧 Création du builder multi-architecture..."
    docker buildx create --name multiarch-builder --use
else
    echo "🔧 Utilisation du builder existant..."
    docker buildx use multiarch-builder
fi

# Build et push multi-architecture
echo "🏗️  Build de l'image pour ARM64 et AMD64..."
docker buildx build \
    --platform linux/amd64,linux/arm64 \
    --tag "$IMAGE_NAME:$VERSION" \
    --tag "$IMAGE_NAME:latest" \
    --push \
    .

echo "✅ Build et push terminé avec succès!"

# Mettre à jour le déploiement Kubernetes
echo "🔄 Mise à jour du déploiement Kubernetes..."
kubectl set image deployment/chat-v2 chat-v2=$IMAGE_NAME:$VERSION -n chat-v2

echo "⏳ Attente du redémarrage..."
kubectl rollout status deployment/chat-v2 -n chat-v2

echo "📤 Transfert de la base de données..."
./scripts/transfer-db.sh

echo ""
echo "✅ Déploiement terminé avec succès!"
echo "📋 Images disponibles:"
echo "   - $IMAGE_NAME:$VERSION"
echo "   - $IMAGE_NAME:latest"
echo "🏗️  Architectures: linux/amd64, linux/arm64"
echo ""
echo "🔍 Vérification des pods:"
kubectl get pods -n chat-v2
echo ""
echo "📱 Test des notifications push:"
echo "1. Ouvrez https://chatv2.fsaidtoumani.live"
echo "2. Activez les notifications push"
echo "3. Vérifiez que la clé VAPID est maintenant disponible"

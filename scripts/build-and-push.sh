#!/bin/bash

# Script de build et push multi-architecture pour Chat V2
# Usage: ./scripts/build-and-push.sh [version]

set -e

# Configuration
IMAGE_NAME="fsaidtoumani/chatv2"
VERSION=${1:-latest}

echo "🚀 Build et push de l'image Docker multi-architecture"
echo "📦 Image: $IMAGE_NAME:$VERSION"

# Vérifier que Docker est installé
if ! command -v docker &> /dev/null; then
    echo "❌ Docker n'est pas installé"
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
echo "📋 Images disponibles:"
echo "   - $IMAGE_NAME:$VERSION"
echo "   - $IMAGE_NAME:latest"
echo "🏗️  Architectures: linux/amd64, linux/arm64"

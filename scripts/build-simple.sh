#!/bin/bash

# Script de build simple pour Chat V2
# Usage: ./scripts/build-simple.sh [version]

set -e

VERSION=${1:-latest}
IMAGE_NAME="fsaidtoumani/chatv2"

echo "🚀 Build de l'image Docker pour Chat V2"
echo "📦 Image: $IMAGE_NAME:$VERSION"

# Vérifier que Docker est installé
if ! command -v docker &> /dev/null; then
    echo "❌ Docker n'est pas installé"
    exit 1
fi

# Vérifier la connexion Docker Hub
if ! docker info > /dev/null 2>&1; then
    echo "❌ Erreur: Docker n'est pas connecté"
    echo "🔐 Connectez-vous avec: docker login"
    exit 1
fi

# Build de l'image pour l'architecture actuelle
echo "🏗️  Build de l'image..."
docker build -t "$IMAGE_NAME:$VERSION" .

# Tag comme latest si ce n'est pas déjà latest
if [ "$VERSION" != "latest" ]; then
    echo "🏷️  Tagging comme latest..."
    docker tag "$IMAGE_NAME:$VERSION" "$IMAGE_NAME:latest"
fi

# Push de l'image
echo "📤 Push de l'image vers Docker Hub..."
docker push "$IMAGE_NAME:$VERSION"

if [ "$VERSION" != "latest" ]; then
    docker push "$IMAGE_NAME:latest"
fi

echo "✅ Build et push terminé avec succès!"
echo "📋 Images disponibles:"
echo "   - $IMAGE_NAME:$VERSION"
echo "   - $IMAGE_NAME:latest"
echo "🏗️  Architecture: $(uname -m)"

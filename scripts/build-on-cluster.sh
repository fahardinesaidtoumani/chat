#!/bin/bash

# Script pour build l'image sur le cluster K3s
# Usage: ./scripts/build-on-cluster.sh

set -e

echo "🐳 Build de l'image sur le cluster K3s..."

# Copier les fichiers vers le master
echo "📁 Copie des fichiers vers k3s-master..."
rsync -av --exclude=node_modules --exclude=.next --exclude=.git . fahar@10.212.151.101:/tmp/chat-v2-build/

# Build sur le master
echo "🔨 Build de l'image sur k3s-master..."
ssh fahar@10.212.151.101 << 'EOF'
cd /tmp/chat-v2-build
sudo docker build -t fsaidtoumani/chatv2:v1.0.0 .
sudo docker push fsaidtoumani/chatv2:v1.0.0
EOF

echo "✅ Build terminé sur le cluster!"

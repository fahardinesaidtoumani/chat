#!/bin/bash

# Script de vérification et préparation du stockage NFS
# Usage: ./scripts/setup-nfs-storage.sh

set -e

echo "🔍 Vérification du stockage NFS"
echo "==============================="

# Configuration NFS
NFS_SERVER="10.212.209.179"
NFS_BASE_PATH="/mnt/hdd/k3s-storage"
CHAT_V2_PATH="$NFS_BASE_PATH/chat-v2"
POSTGRES_PATH="$NFS_BASE_PATH/postgres"

echo "📡 Serveur NFS: $NFS_SERVER"
echo "📁 Chemin de base: $NFS_BASE_PATH"

# Vérifier la connectivité NFS
echo "🔌 Test de connectivité NFS..."
if ping -c 1 $NFS_SERVER &> /dev/null; then
    echo "✅ Serveur NFS accessible"
else
    echo "❌ Impossible d'atteindre le serveur NFS"
    exit 1
fi

# Vérifier les exports NFS
echo "📋 Vérification des exports NFS..."
if showmount -e $NFS_SERVER | grep -q "$NFS_BASE_PATH"; then
    echo "✅ Export NFS trouvé"
else
    echo "❌ Export NFS non trouvé sur $NFS_SERVER"
    echo "📝 Exports disponibles:"
    showmount -e $NFS_SERVER || echo "   Aucun export visible"
    exit 1
fi

# Tester le montage temporaire
echo "🔧 Test de montage temporaire..."
TEMP_MOUNT="/tmp/nfs-test-$$"
mkdir -p $TEMP_MOUNT

if mount -t nfs $NFS_SERVER:$NFS_BASE_PATH $TEMP_MOUNT 2>/dev/null; then
    echo "✅ Montage NFS réussi"
    
    # Vérifier les permissions
    echo "📝 Vérification des permissions..."
    if [ -w "$TEMP_MOUNT" ]; then
        echo "✅ Permissions d'écriture OK"
    else
        echo "❌ Pas de permissions d'écriture"
    fi
    
    # Créer les dossiers si nécessaire
    echo "📁 Création des dossiers d'application..."
    mkdir -p "$TEMP_MOUNT/chat-v2"
    mkdir -p "$TEMP_MOUNT/postgres"
    
    # Vérifier les permissions sur les sous-dossiers
    if [ -w "$TEMP_MOUNT/chat-v2" ] && [ -w "$TEMP_MOUNT/postgres" ]; then
        echo "✅ Permissions sur les sous-dossiers OK"
    else
        echo "❌ Problème de permissions sur les sous-dossiers"
    fi
    
    # Nettoyer
    umount $TEMP_MOUNT
    rmdir $TEMP_MOUNT
else
    echo "❌ Échec du montage NFS"
    exit 1
fi

echo ""
echo "✅ Configuration NFS validée!"
echo "📋 Points vérifiés:"
echo "   - Connectivité au serveur NFS"
echo "   - Exports disponibles"
echo "   - Permissions d'écriture"
echo "   - Dossiers d'application créés"
echo ""
echo "🚀 Prêt pour le déploiement!"

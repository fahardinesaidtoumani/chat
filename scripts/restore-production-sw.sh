#!/bin/bash

# Script pour restaurer le Service Worker de production

echo "🔄 Restauration du Service Worker de production..."

# Copier le Service Worker de production original
if [ -f "public/sw-original.js" ]; then
    cp public/sw-original.js public/sw.js
    echo "✅ Service Worker de production restauré"
else
    echo "⚠️  Fichier sw-original.js non trouvé"
    echo "   Utilisez 'npm run build' pour générer un nouveau SW de production"
fi

echo "🎯 Pour démarrer en production : npm run build && npm start"
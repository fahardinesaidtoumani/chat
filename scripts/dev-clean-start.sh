#!/bin/bash

# Script pour démarrer le développement avec un environnement propre

echo "🧹 Nettoyage de l'environnement de développement..."

# Nettoyer le cache Next.js
if [ -d ".next" ]; then
    echo "🗑️ Suppression du cache .next"
    rm -rf .next
fi

# Nettoyer node_modules/.cache si présent
if [ -d "node_modules/.cache" ]; then
    echo "🗑️ Suppression du cache node_modules/.cache"
    rm -rf node_modules/.cache
fi

# S'assurer que NODE_ENV est bien défini pour le développement
export NODE_ENV=development

echo "✅ Environnement nettoyé!"
echo "🚀 Démarrage du serveur de développement..."

# Démarrer avec un port spécifique et des options de debugging
PORT=3010 node server.js

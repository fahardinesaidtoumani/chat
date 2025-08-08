#!/bin/bash

echo "🔍 Diagnostic complet du problème de développement..."

# Fonction pour afficher les titres
print_section() {
    echo ""
    echo "=" $(printf '%.0s=' {1..50})
    echo "  $1"
    echo "=" $(printf '%.0s=' {1..50})
}

# 1. Vérifier les processus en cours
print_section "1. PROCESSUS EN COURS"
echo "Processus Node.js actifs :"
ps aux | grep node | grep -v grep || echo "Aucun processus Node.js trouvé"

echo ""
echo "Ports utilisés autour de 3010 :"
ss -tlnp | grep -E ":(301[0-9]|3000)" || echo "Aucun port trouvé"

# 2. État des caches
print_section "2. ÉTAT DES CACHES"
if [ -d ".next" ]; then
    echo "📁 Cache .next présent - Taille : $(du -sh .next)"
    echo "📁 Dernière modification : $(stat -c %y .next)"
else
    echo "✅ Pas de cache .next"
fi

if [ -d "node_modules/.cache" ]; then
    echo "📁 Cache node_modules présent - Taille : $(du -sh node_modules/.cache)"
else
    echo "✅ Pas de cache node_modules"
fi

# 3. Configuration actuelle
print_section "3. CONFIGURATION"
echo "NODE_ENV: ${NODE_ENV:-'non défini'}"
echo "Mode Next.js détecté dans package.json :"
grep -A 10 -B 2 '"scripts"' package.json

# 4. Test de l'API version
print_section "4. TEST API VERSION"
if command -v curl &> /dev/null; then
    echo "Test de l'API version :"
    curl -s "http://localhost:3010/api/version" | head -200 || echo "❌ API non accessible"
else
    echo "⚠️ curl non disponible, impossible de tester l'API"
fi

# 5. Vérification du service worker
print_section "5. SERVICE WORKER"
if [ -f "public/sw.js" ]; then
    echo "📄 Service Worker présent"
    echo "Première ligne :"
    head -n 1 public/sw.js
    echo "Taille : $(wc -l < public/sw.js) lignes"
else
    echo "❌ Service Worker manquant"
fi

# 6. Actions de nettoyage
print_section "6. ACTIONS DE NETTOYAGE"

read -p "Voulez-vous nettoyer tous les caches ? (y/N) " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🧹 Nettoyage en cours..."
    
    # Tuer tous les processus Node.js du projet
    echo "🔪 Arrêt des processus Node.js..."
    pkill -f "node.*server.js" || echo "Aucun processus à arrêter"
    
    # Nettoyer les caches
    echo "🗑️ Suppression des caches..."
    rm -rf .next
    rm -rf node_modules/.cache
    rm -rf public/.next
    
    # Attendre un peu
    sleep 2
    
    echo "✅ Nettoyage terminé!"
    
    read -p "Voulez-vous redémarrer le serveur ? (y/N) " -n 1 -r
    echo ""
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "🚀 Redémarrage du serveur..."
        export NODE_ENV=development
        PORT=3010 node server.js
    fi
else
    echo "Nettoyage annulé."
fi

print_section "DIAGNOSTIC TERMINÉ"

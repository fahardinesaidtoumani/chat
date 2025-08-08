#!/bin/bash

# Script de développement optimisé pour Next.js
# Résout les problèmes de cache et de synchronisation

echo "🚀 Démarrage du serveur de développement optimisé..."

# 1. Nettoyer tous les caches
echo "🧹 Nettoyage des caches..."
rm -rf .next
rm -rf node_modules/.cache
rm -rf public/sw-*.js

# 2. S'assurer que les variables d'environnement sont correctes
export NODE_ENV=development
export NEXT_TELEMETRY_DISABLED=1

# 3. Désinstaller tous les Service Workers existants
echo "🔧 Désinstallation des Service Workers..."
cat > public/sw-unregister.html << 'EOF'
<!DOCTYPE html>
<html>
<head>
    <title>Unregister SW</title>
</head>
<body>
    <script>
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then(function(registrations) {
            for(let registration of registrations) {
                registration.unregister();
                console.log('SW unregistered:', registration);
            }
        });
    }
    window.close();
    </script>
</body>
</html>
EOF

# 4. Utiliser le Service Worker de développement
echo "📝 Copie du Service Worker de développement..."
cp public/sw-dev.js public/sw.js

# 5. Démarrer le serveur avec les bonnes options
echo "✅ Environnement prêt!"
echo "🔥 Démarrage du serveur Next.js..."

# Utiliser next dev directement pour un meilleur hot reload
PORT=3010 npx next dev --turbo
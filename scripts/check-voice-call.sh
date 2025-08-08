#!/bin/bash

echo "🔧 Diagnostic du Système d'Appel Vocal"
echo "====================================="

# Vérifier que le serveur tourne
echo -n "1. Serveur en cours d'exécution... "
if curl -s http://localhost:3010/api/voice-call/test > /dev/null 2>&1; then
    echo "✅ OK"
else
    echo "❌ ERREUR - Le serveur ne répond pas sur le port 3010"
    echo "   Solution: Exécuter 'npm run dev'"
    exit 1
fi

# Vérifier l'API d'appel vocal
echo -n "2. API d'appel vocal... "
response=$(curl -s http://localhost:3010/api/voice-call/test)
if echo "$response" | grep -q '"success":true'; then
    echo "✅ OK"
else
    echo "❌ ERREUR - L'API d'appel vocal ne fonctionne pas"
    echo "   Réponse: $response"
fi

# Vérifier les dépendances npm
echo -n "3. Dépendances nécessaires... "
if npm list socket.io socket.io-client framer-motion @heroicons/react > /dev/null 2>&1; then
    echo "✅ OK"
else
    echo "⚠️  ATTENTION - Certaines dépendances manquent"
    echo "   Solution: Exécuter 'npm install'"
fi

# Vérifier les fichiers clés
echo -n "4. Fichiers d'appel vocal... "
files_missing=0
for file in "src/hooks/useVoiceCall.ts" "src/components/chat/VoiceCallPopup.tsx" "src/components/chat/AudioTestDialog.tsx"; do
    if [ ! -f "$file" ]; then
        echo "❌ Fichier manquant: $file"
        files_missing=1
    fi
done

if [ $files_missing -eq 0 ]; then
    echo "✅ OK"
fi

# Vérifier la configuration
echo -n "5. Configuration WebRTC... "
if echo "$response" | grep -q '"webrtc"'; then
    echo "✅ OK"
else
    echo "⚠️  Configuration WebRTC introuvable"
fi

echo ""
echo "🎯 Instructions pour tester l'audio:"
echo ""
echo "1. Ouvrir deux onglets sur http://localhost:3010"
echo "2. Se connecter avec des utilisateurs différents"
echo "3. Cliquer sur 📞 pour passer un appel"
echo "4. Accepter l'appel dans le deuxième onglet"
echo "5. Vérifier l'indicateur 🔊 dans l'interface"
echo ""
echo "🔍 En cas de problème d'audio:"
echo ""
echo "• Autoriser l'autoplay dans les paramètres du navigateur"
echo "• Vérifier les permissions microphone"
echo "• Utiliser le bouton ⚙️ pour tester l'audio"
echo "• Consulter la console (F12) pour les erreurs"
echo ""
echo "📖 Guide complet: VOICE-CALL-TROUBLESHOOTING.md"

#!/bin/bash

# 🧪 Script de Test - Correction Audio Unidirectionnel
# Usage: ./test-audio-fix.sh

echo "🧪 DÉMARRAGE DU TEST DE CORRECTION AUDIO"
echo "========================================"

echo ""
echo "📋 INSTRUCTIONS DE TEST:"
echo "1. Ouvrir 2 onglets du navigateur"
echo "2. Se connecter avec 2 utilisateurs différents" 
echo "3. Passer un appel du premier vers le second"
echo "4. Vérifier les logs dans la console F12"

echo ""
echo "🔍 LOGS À VÉRIFIER CÔTÉ APPELANT:"
echo "✅ '[VoiceCall] Création de la connection peer'"
echo "✅ '[VoiceCall] Transceiver audio créé avec direction sendrecv'"
echo "✅ '[VoiceCall] Ajout de la track audio à la connexion peer de l'appelant'"
echo "✅ '[VoiceCall] Réponse WebRTC appliquée avec succès'"
echo "✅ '[VoiceCall] Stream distant reçu' ← CRITIQUE"
echo "✅ '[VoiceCall] ✅ Stream distant correctement reçu par l\'appelant'"

echo ""
echo "🔍 LOGS À VÉRIFIER CÔTÉ DESTINATAIRE:"
echo "✅ '[VoiceCall] 🔧 CORRECTION: Ajout du stream local du destinataire AVANT setRemoteDescription'"
echo "✅ '[VoiceCall] Ajout PRÉALABLE de la track audio à la connexion peer'"
echo "✅ '[VoiceCall] Stream distant reçu'"

echo ""
echo "🚨 LOGS D'ERREUR À SURVEILLER:"
echo "❌ '[VoiceCall] 🚨 PROBLÈME: L\'appelant n\'a pas reçu de stream distant'"
echo "❌ '[VoiceCall] ATTENTION: Le stream du destinataire n\'a pas de piste audio!'"
echo "❌ '[VoiceCall] Aucun stream local disponible pour le destinataire!'"

echo ""
echo "🎯 RÉSULTAT ATTENDU:"
echo "- L'appelant entend le destinataire ✅"
echo "- Le destinataire entend l'appelant ✅" 
echo "- Audio bidirectionnel fonctionnel ✅"

echo ""
echo "🔧 EN CAS DE PROBLÈME:"
echo "1. Vérifier les permissions microphone"
echo "2. Recharger les deux onglets"
echo "3. Réessayer l'appel"
echo "4. Consulter DIAGNOSTIC-AUDIO-UNIDIRECTIONNEL.md"

echo ""
echo "📊 Diagnostic automatique en cours..."

# Vérifier que le serveur tourne
if ! pgrep -f "node.*server" > /dev/null; then
    echo "⚠️ ATTENTION: Le serveur ne semble pas fonctionner"
    echo "   Démarrez avec: npm run dev"
fi

# Vérifier les ports
if ! netstat -an | grep -q ":3010.*LISTEN"; then
    echo "⚠️ ATTENTION: Port 3010 non ouvert"
fi

echo ""
echo "✅ Script de test prêt - Effectuez maintenant le test manuel"
echo "📝 Rapport de test attendu dans les logs de la console"

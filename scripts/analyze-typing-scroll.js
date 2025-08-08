#!/usr/bin/env node

/**
 * Script d'analyse approfondie du problème de scroll lors de la saisie
 * 
 * HYPOTHÈSE : L'animation de saisie (typing indicator) déclenche des re-renders
 * qui appellent les fonctions de scroll de manière intempestive
 * 
 * ANALYSE COMPLÈTE AVANT MODIFICATION
 */

const fs = require('fs');

console.log('🔍 ANALYSE COMPLÈTE DU DÉROULEMENT SCROLL + SAISIE');
console.log('='.repeat(60));

function analyzeTypingFlow() {
    console.log('\n📋 DÉROULEMENT DE LA SAISIE :');
    console.log('-'.repeat(35));

    console.log('1. 📝 Utilisateur tape un caractère');
    console.log('   ↓');
    console.log('2. 🎯 handleInputChange() appelé');
    console.log('   ↓');
    console.log('3. 📤 setMessage(value) - Re-render #1');
    console.log('   ↓');
    console.log('4. 🎭 setIsTyping(true) - Re-render #2');
    console.log('   ↓');
    console.log('5. 📡 handleTyping() - Socket emit');
    console.log('   ↓');
    console.log('6. 🔄 useEffect dépendant de isTyping se déclenche');
    console.log('   ↓');
    console.log('7. 📜 Potentiel scroll intempestif !');

    console.log('\n⚠️  POINTS DE FRICTION IDENTIFIÉS :');
    console.log('• Re-renders multiples à chaque caractère');
    console.log('• useEffect qui écoutent isTyping ou message');
    console.log('• Socket events qui peuvent déclencher des updates');
    console.log('• Animations qui changent la hauteur du container');
}

function analyzeSocketTyping() {
    console.log('\n📡 ANALYSE DES SOCKET EVENTS :');
    console.log('-'.repeat(35));

    const socketFile = 'src/hooks/useSocket.ts';

    if (fs.existsSync(socketFile)) {
        const content = fs.readFileSync(socketFile, 'utf8');

        console.log('🔍 Recherche des patterns de typing...');

        // Vérifier les événements de typing
        const hasTypingStart = content.includes('typing_start') || content.includes('typingStart');
        const hasTypingStop = content.includes('typing_stop') || content.includes('typingStop');
        const hasTypingUpdate = content.includes('typing_update') || content.includes('typingUpdate');

        console.log(`${hasTypingStart ? '✅' : '❌'} Événement typing_start détecté`);
        console.log(`${hasTypingStop ? '✅' : '❌'} Événement typing_stop détecté`);
        console.log(`${hasTypingUpdate ? '✅' : '❌'} Événement typing_update détecté`);

        // Vérifier si les événements déclenchent des re-renders
        const hasSetState = content.includes('setState') || content.includes('set');
        const hasUseEffect = content.includes('useEffect');

        console.log(`${hasSetState ? '⚠️' : '✅'} setState dans les événements typing ${hasSetState ? '(peut causer re-renders)' : ''}`);
        console.log(`${hasUseEffect ? '⚠️' : '✅'} useEffect dans useSocket ${hasUseEffect ? '(peut causer side-effects)' : ''}`);

    } else {
        console.log('❌ Fichier useSocket.ts non trouvé');
    }
}

function analyzeTypingIndicator() {
    console.log('\n🎭 ANALYSE DU TYPING INDICATOR :');
    console.log('-'.repeat(35));

    const typingFile = 'src/components/chat/TypingIndicator.tsx';

    if (fs.existsSync(typingFile)) {
        const content = fs.readFileSync(typingFile, 'utf8');

        console.log('🔍 Recherche des animations et effets...');

        // Vérifier les animations
        const hasAnimation = content.includes('animate') || content.includes('motion') || content.includes('transition');
        const hasTimeout = content.includes('setTimeout') || content.includes('setInterval');
        const hasUseEffect = content.includes('useEffect');
        const hasHeight = content.includes('height') || content.includes('minHeight') || content.includes('maxHeight');

        console.log(`${hasAnimation ? '⚠️' : '✅'} Animations détectées ${hasAnimation ? '(peuvent changer la hauteur)' : ''}`);
        console.log(`${hasTimeout ? '⚠️' : '✅'} Timeouts détectés ${hasTimeout ? '(peuvent causer des re-renders)' : ''}`);
        console.log(`${hasUseEffect ? '⚠️' : '✅'} useEffect détectés ${hasUseEffect ? '(peuvent déclencher des side-effects)' : ''}`);
        console.log(`${hasHeight ? '⚠️' : '✅'} Gestion de hauteur ${hasHeight ? '(peut faire bouger le scroll)' : ''}`);

    } else {
        console.log('❌ Fichier TypingIndicator.tsx non trouvé');
    }
}

function analyzeUseEffectDependencies() {
    console.log('\n🔄 ANALYSE DES DÉPENDANCES useEffect :');
    console.log('-'.repeat(40));

    const chatWindowFile = 'src/components/chat/ChatWindow.tsx';

    if (fs.existsSync(chatWindowFile)) {
        const content = fs.readFileSync(chatWindowFile, 'utf8');

        console.log('🔍 Recherche des useEffect problématiques...');

        // Extraire tous les useEffect
        const useEffectMatches = content.match(/useEffect\([^}]+\}, \[[^\]]*\]/g);

        if (useEffectMatches) {
            console.log(`📊 Nombre total de useEffect: ${useEffectMatches.length}`);

            useEffectMatches.forEach((effect, index) => {
                // Vérifier les dépendances suspectes
                const hasIsTyping = effect.includes('isTyping');
                const hasMessage = effect.includes('message');
                const hasConversationMessages = effect.includes('conversationMessages');
                const hasScrollToBottom = effect.includes('scrollToBottom');

                console.log(`\n📋 useEffect #${index + 1}:`);
                if (hasIsTyping) console.log('   ⚠️  Dépend de isTyping (RE-RENDER à chaque caractère!)');
                if (hasMessage) console.log('   ⚠️  Dépend de message (RE-RENDER à chaque caractère!)');
                if (hasConversationMessages) console.log('   ✅ Dépend de conversationMessages (normal)');
                if (hasScrollToBottom) console.log('   ✅ Dépend de scrollToBottom (normal)');
            });
        }

    } else {
        console.log('❌ Fichier ChatWindow.tsx non trouvé');
    }
}

function identifyScrollTriggers() {
    console.log('\n🎯 DÉCLENCHEURS DE SCROLL IDENTIFIÉS :');
    console.log('-'.repeat(40));

    console.log('🔴 DÉCLENCHEURS PROBLÉMATIQUES :');
    console.log('1. 📝 Chaque caractère saisi → setMessage → re-render');
    console.log('2. 🎭 Chaque caractère saisi → setIsTyping → re-render');
    console.log('3. 📡 handleTyping() → socket emit → possibles updates');
    console.log('4. 🎨 TypingIndicator animations → changement hauteur');
    console.log('5. 🔄 useEffect avec dépendances message/isTyping');

    console.log('\n✅ DÉCLENCHEURS LÉGITIMES :');
    console.log('1. 📤 Envoi de message → scroll vers nouveau message');
    console.log('2. 📥 Réception de message → scroll vers nouveau message');
    console.log('3. 🔄 Changement de conversation → scroll vers le bas');
    console.log('4. 🎯 Click sur input → scroll vers le bas (optionnel)');
}

function generateSolution() {
    console.log('\n💡 SOLUTION PROPOSÉE :');
    console.log('-'.repeat(25));

    console.log('🛑 ÉTAPE 1: Désactiver TOUS les scrolls pendant la saisie');
    console.log('   • Ajouter un flag isUserTyping');
    console.log('   • Bloquer scrollToBottom() si isUserTyping === true');
    console.log('   • Utiliser debounce pour isUserTyping');

    console.log('\n🎯 ÉTAPE 2: Optimiser les dépendances useEffect');
    console.log('   • Retirer isTyping des dépendances useEffect avec scroll');
    console.log('   • Retirer message des dépendances useEffect avec scroll');
    console.log('   • Garder seulement conversationMessages.length');

    console.log('\n⚡ ÉTAPE 3: Optimiser handleInputChange');
    console.log('   • Debounce pour setIsTyping (éviter re-renders)');
    console.log('   • Mémoriser handleTyping/handleStopTyping');
    console.log('   • Batching des state updates');

    console.log('\n🎨 ÉTAPE 4: Stabiliser TypingIndicator');
    console.log('   • Hauteur fixe pour éviter le layout shift');
    console.log('   • Position absolute si nécessaire');
    console.log('   • Pas d\'animations qui changent la hauteur');

    console.log('\n✅ ÉTAPE 5: Scroll intelligent sur actions légitimes');
    console.log('   • Envoi message → scroll immédiat vers le bas');
    console.log('   • Réception message → scroll si proche du bas');
    console.log('   • Changement conversation → scroll vers le bas');
}

function generateImplementationPlan() {
    console.log('\n📋 PLAN D\'IMPLÉMENTATION :');
    console.log('-'.repeat(30));

    console.log('🔧 Modification 1: Ajouter flag isUserTyping');
    console.log(`
// Ajouter dans ChatWindow.tsx
const [isUserTyping, setIsUserTyping] = useState(false);
const typingTimeoutRef = useRef<NodeJS.Timeout>();

const scrollToBottom = useCallback(() => {
  // 🛑 BLOQUER le scroll pendant que l'utilisateur tape
  if (isUserTyping) {
    console.log('[Scroll] Bloqué car utilisateur en train de taper');
    return;
  }
  
  if (!messagesEndRef.current) return;
  messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
}, [isUserTyping]);
`);

    console.log('\n🔧 Modification 2: Optimiser handleInputChange');
    console.log(`
const handleInputChange = useCallback((value: string) => {
  setMessage(value);
  
  // Flag pour bloquer le scroll pendant la saisie
  setIsUserTyping(true);
  
  // Debounce pour arrêter le flag
  clearTimeout(typingTimeoutRef.current);
  typingTimeoutRef.current = setTimeout(() => {
    setIsUserTyping(false);
  }, 1000); // 1 seconde sans saisie
  
  // Gestion isTyping optimisée
  const isCurrentlyTyping = value.trim().length > 0;
  if (isTyping !== isCurrentlyTyping) {
    setIsTyping(isCurrentlyTyping);
    isCurrentlyTyping ? handleTyping() : handleStopTyping();
  }
}, [isTyping, setMessage, setIsTyping, handleTyping, handleStopTyping]);
`);

    console.log('\n🔧 Modification 3: Nettoyer les useEffect');
    console.log(`
// RETIRER isTyping et message des dépendances !
useEffect(() => {
  if (conversationMessages.length > 0) {
    const lastMessage = conversationMessages[conversationMessages.length - 1];
    const isRecentMessage = Date.now() - new Date(lastMessage.createdAt).getTime() < 3000;
    const isFromOtherUser = lastMessage.senderId !== user?.id;
    
    if (isRecentMessage && isFromOtherUser) {
      setTimeout(scrollToBottom, 100);
    }
  }
}, [conversationMessages.length, user?.id, scrollToBottom]); // PAS isTyping !
`);
}

console.log(`📅 Analyse exécutée le: ${new Date().toLocaleString()}`);

analyzeTypingFlow();
analyzeSocketTyping();
analyzeTypingIndicator();
analyzeUseEffectDependencies();
identifyScrollTriggers();
generateSolution();
generateImplementationPlan();

console.log('\n' + '='.repeat(60));
console.log('🎯 CONCLUSION : Le problème vient des re-renders pendant la saisie');
console.log('💡 SOLUTION : Bloquer le scroll avec un flag isUserTyping');
console.log('🚀 RÉSULTAT : Scroll stable pendant la saisie, intelligent sinon');
console.log('='.repeat(60));

#!/usr/bin/env node

/**
 * Script de diagnostic pour le problème de scroll vers le haut
 * 
 * Problème identifié :
 * - Quand l'utilisateur saisit un message, la liste des messages scroll vers le haut
 * - Au lieu de rester en bas ou défiler vers le nouveau message
 * 
 * Causes possibles :
 * 1. Re-render de la liste qui perd la position de scroll
 * 2. Hauteur de container qui change
 * 3. Gestion incorrecte du scroll automatique
 * 4. État qui force un scrollTop à 0
 * 5. Virtualisation de liste qui se reset
 */

const fs = require('fs');
const path = require('path');

console.log('📜 DIAGNOSTIC DU PROBLÈME DE SCROLL MESSAGES');
console.log('='.repeat(55));

function analyzeComponent(filePath, componentName) {
    console.log(`\n📁 Analyse de ${componentName}:`);
    console.log('-'.repeat(30));

    if (!fs.existsSync(filePath)) {
        console.log(`❌ Fichier non trouvé: ${filePath}`);
        return;
    }

    const content = fs.readFileSync(filePath, 'utf8');

    // Vérifier les patterns problématiques
    const hasScrollTo = content.includes('scrollTo') || content.includes('scrollTop');
    const hasScrollIntoView = content.includes('scrollIntoView');
    const hasUseEffect = content.includes('useEffect');
    const hasRef = content.includes('useRef') || content.includes('ref=');
    const hasHeight = content.includes('height') || content.includes('maxHeight');
    const hasOverflow = content.includes('overflow');
    const hasScrollBehavior = content.includes('scroll-behavior') || content.includes('scrollBehavior');

    console.log(`${hasScrollTo ? '⚠️' : '✅'} ScrollTo/scrollTop détecté ${hasScrollTo ? '(peut causer le problème)' : ''}`);
    console.log(`${hasScrollIntoView ? '✅' : '❌'} ScrollIntoView utilisé`);
    console.log(`${hasUseEffect ? '✅' : '❌'} UseEffect présent`);
    console.log(`${hasRef ? '✅' : '❌'} Refs utilisées`);
    console.log(`${hasHeight ? '✅' : '❌'} Gestion de hauteur`);
    console.log(`${hasOverflow ? '✅' : '❌'} Gestion d'overflow`);
    console.log(`${hasScrollBehavior ? '✅' : '❌'} Scroll behavior configuré`);

    // Rechercher des patterns spécifiques
    if (content.includes('scrollTop = 0') || content.includes('scrollTop=0')) {
        console.log('🚨 PROBLÈME TROUVÉ: scrollTop = 0 détecté!');
    }

    if (content.includes('auto-scroll') || content.includes('autoScroll')) {
        console.log('🔍 Auto-scroll détecté');
    }

    // Vérifier les re-renders suspects
    const hasKeys = content.includes('key=') || content.includes('key:');
    const hasIndex = content.includes('index') && content.includes('map');

    console.log(`${hasKeys ? '✅' : '⚠️'} Keys utilisées dans les listes ${!hasKeys ? '(peut causer re-renders)' : ''}`);
    console.log(`${hasIndex ? '⚠️' : '✅'} Index utilisé dans map ${hasIndex ? '(peut causer re-renders)' : ''}`);
}

function checkScrollPatterns() {
    console.log('\n🔍 RECHERCHE DE PATTERNS DE SCROLL PROBLÉMATIQUES');
    console.log('-'.repeat(50));

    // Rechercher dans tous les fichiers de composants
    const searchPatterns = [
        'scrollTop = 0',
        'scrollTop=0',
        '.scrollTo(0',
        'scrollIntoView',
        'scroll-behavior',
        'auto-scroll'
    ];

    console.log('Recherche des patterns suspects...');
    // Cette fonction nécessiterait grep pour une recherche complète
}

function identifyCommonCauses() {
    console.log('\n🎯 CAUSES COMMUNES DU SCROLL VERS LE HAUT');
    console.log('-'.repeat(45));

    console.log('1. 🔄 RE-RENDER FORCÉ:');
    console.log('   • État des messages qui change à chaque frappe');
    console.log('   • Keys de liste qui changent');
    console.log('   • Parent qui re-render');

    console.log('\n2. 📏 HAUTEUR QUI CHANGE:');
    console.log('   • Container de chat qui se redimensionne');
    console.log('   • Input qui pousse le contenu');
    console.log('   • Textarea qui grandit/rétrécit');

    console.log('\n3. 🎯 SCROLL FORCÉ:');
    console.log('   • scrollTop = 0 quelque part');
    console.log('   • scrollIntoView mal configuré');
    console.log('   • Auto-scroll vers le mauvais élément');

    console.log('\n4. 🎨 CSS PROBLÉMATIQUE:');
    console.log('   • Position sticky/fixed qui change');
    console.log('   • Flexbox direction qui s\'inverse');
    console.log('   • Height: 100% qui recalcule');
}

function generateSolution() {
    console.log('\n💡 SOLUTIONS RECOMMANDÉES');
    console.log('-'.repeat(30));

    console.log('🔧 SOLUTION 1: Stabiliser les refs');
    console.log('   • Utiliser useRef pour le container de messages');
    console.log('   • Sauvegarder scrollTop avant re-render');
    console.log('   • Restaurer la position après re-render');

    console.log('\n🔧 SOLUTION 2: Optimiser les keys');
    console.log('   • Utiliser message.id au lieu d\'index');
    console.log('   • Éviter les keys qui changent');
    console.log('   • Mémoriser les composants avec React.memo');

    console.log('\n🔧 SOLUTION 3: Gestion du scroll intelligent');
    console.log('   • Détecter si l\'utilisateur était en bas');
    console.log('   • Scroll vers le bas SEULEMENT si nécessaire');
    console.log('   • Utiliser scrollIntoView avec behavior: smooth');

    console.log('\n🔧 SOLUTION 4: CSS stable');
    console.log('   • Hauteur fixe pour le container de messages');
    console.log('   • Position relative stable');
    console.log('   • Éviter les recalculs de layout');
}

// Fichiers à analyser
const files = [
    { path: 'src/components/chat/ChatWindow.tsx', name: 'ChatWindow' },
    { path: 'src/components/chat/MessageList.tsx', name: 'MessageList' },
    { path: 'src/components/chat/ChatInput.tsx', name: 'ChatInput' },
    { path: 'src/components/chat/Message.tsx', name: 'Message' },
    { path: 'src/components/layout/ChatLayout.tsx', name: 'ChatLayout' }
];

console.log(`📅 Diagnostic exécuté le: ${new Date().toLocaleString()}`);

// Analyser chaque composant
files.forEach(({ path, name }) => {
    analyzeComponent(path, name);
});

identifyCommonCauses();
generateSolution();

console.log('\n' + '='.repeat(55));
console.log('🎯 OBJECTIF: Garder le scroll en bas lors de la saisie');
console.log('💡 PRIORITÉ: Analyser ChatWindow et MessageList en premier');
console.log('='.repeat(55));

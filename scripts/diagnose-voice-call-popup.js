#!/usr/bin/env node

/**
 * Script de diagnostic pour le problème du VoiceCallPopup
 * 
 * Problème identifié :
 * - Le hook useVoiceCall est appelé séparément dans ChatWindow et VoiceCallPopup
 * - Chaque appel crée une instance séparée du hook
 * - Les données ne sont pas partagées entre les composants
 * 
 * Symptômes :
 * - ChatWindow voit currentCall avec status: 'calling' puis 'connected'
 * - VoiceCallPopup voit toujours currentCall: undefined
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 DIAGNOSTIC DU PROBLÈME VOICE CALL POPUP');
console.log('='.repeat(50));

// Chemins des fichiers à analyser
const files = {
    useVoiceCall: 'src/hooks/useVoiceCall.ts',
    chatLayout: 'src/components/layout/ChatLayout.tsx',
    voiceCallPopup: 'src/components/chat/VoiceCallPopup.tsx',
    chatWindow: 'src/components/chat/ChatWindow.tsx'
};

function analyzeFile(filePath, fileName) {
    console.log(`\n📁 Analyse de ${fileName}:`);
    console.log('-'.repeat(30));

    if (!fs.existsSync(filePath)) {
        console.log(`❌ Fichier non trouvé: ${filePath}`);
        return;
    }

    const content = fs.readFileSync(filePath, 'utf8');

    // Recherche des imports et utilisations de useVoiceCall
    const useVoiceCallImport = content.match(/import.*useVoiceCall.*from/);
    const useVoiceCallUsage = content.match(/const.*useVoiceCall\(\)/g);
    const destructuredVars = content.match(/const\s*{([^}]+)}\s*=\s*useVoiceCall\(\)/);

    if (useVoiceCallImport) {
        console.log(`✅ Import trouvé: ${useVoiceCallImport[0]}`);
    } else {
        console.log('❌ Aucun import de useVoiceCall trouvé');
    }

    if (useVoiceCallUsage) {
        console.log(`✅ Utilisation trouvée: ${useVoiceCallUsage.join(', ')}`);

        if (destructuredVars) {
            const vars = destructuredVars[1].split(',').map(v => v.trim());
            console.log(`📋 Variables destructurées: ${vars.join(', ')}`);
        }
    } else {
        console.log('❌ Aucune utilisation directe de useVoiceCall trouvée');
    }
}

function checkVoiceCallContext() {
    console.log('\n🎯 ANALYSE DU CONTEXTE VOICE CALL');
    console.log('-'.repeat(40));

    const contextPath = 'src/contexts/VoiceCallContext.tsx';

    if (fs.existsSync(contextPath)) {
        console.log('✅ VoiceCallContext trouvé');
        const content = fs.readFileSync(contextPath, 'utf8');

        // Vérifier si le contexte exporte un Provider
        if (content.includes('VoiceCallProvider')) {
            console.log('✅ VoiceCallProvider trouvé dans le contexte');
        } else {
            console.log('❌ VoiceCallProvider non trouvé dans le contexte');
        }

        // Vérifier si le hook utilise le contexte
        if (content.includes('createContext') || content.includes('useContext')) {
            console.log('✅ Le fichier utilise React Context API');
        } else {
            console.log('❌ Le fichier n\'utilise pas React Context API');
        }
    } else {
        console.log('❌ VoiceCallContext non trouvé - PROBLÈME IDENTIFIÉ !');
        console.log('💡 Le hook useVoiceCall devrait utiliser un Context partagé');
    }
}

function analyzeProblem() {
    console.log('\n🔧 ANALYSE DU PROBLÈME');
    console.log('-'.repeat(25));

    console.log('📋 Problème actuel :');
    console.log('   • Chaque composant appelle useVoiceCall() indépendamment');
    console.log('   • Crée des instances séparées avec des états isolés');
    console.log('   • ChatWindow et VoiceCallPopup ne partagent pas les données');

    console.log('\n💡 Solution recommandée :');
    console.log('   1. Créer un VoiceCallContext avec React Context API');
    console.log('   2. Envelopper l\'application avec VoiceCallProvider');
    console.log('   3. Modifier useVoiceCall pour utiliser le contexte partagé');
    console.log('   4. Tous les composants partageront le même état');
}

function generateSolution() {
    console.log('\n🛠️  PLAN DE CORRECTION');
    console.log('-'.repeat(25));

    console.log('Étape 1: Créer VoiceCallContext');
    console.log('   Fichier: src/contexts/VoiceCallContext.tsx');

    console.log('\nÉtape 2: Modifier useVoiceCall.ts');
    console.log('   • Utiliser useContext au lieu de state local');
    console.log('   • Garder la logique métier dans le hook');

    console.log('\nÉtape 3: Intégrer le Provider');
    console.log('   • Ajouter VoiceCallProvider dans layout.tsx ou App');
    console.log('   • Envelopper les composants qui utilisent les appels');

    console.log('\nÉtape 4: Tests');
    console.log('   • Vérifier que currentCall est partagé');
    console.log('   • Tester les transitions d\'état');
    console.log('   • Valider l\'affichage du popup');
}

// Exécution du diagnostic
console.log(`📅 Diagnostic exécuté le: ${new Date().toLocaleString()}`);

// Analyser chaque fichier
for (const [key, filePath] of Object.entries(files)) {
    analyzeFile(filePath, key);
}

// Vérifier le contexte
checkVoiceCallContext();

// Analyser le problème
analyzeProblem();

// Générer la solution
generateSolution();

console.log('\n' + '='.repeat(50));
console.log('🎯 RÉSUMÉ : Instances multiples de useVoiceCall causent l\'isolation des données');
console.log('💡 SOLUTION : Implémenter un Context React partagé');
console.log('='.repeat(50));
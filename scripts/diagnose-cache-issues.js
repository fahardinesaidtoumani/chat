#!/usr/bin/env node

/**
 * Script de diagnostic et correction du cache PWA
 * 
 * Problèmes identifiés :
 * - Les utilisateurs doivent faire Ctrl+F5 pour voir les nouvelles versions
 * - Le cache n'est pas vidé automatiquement
 * - Les mises à jour ne sont pas forcées
 * 
 * Solutions à implémenter :
 * 1. Forcer la mise à jour du Service Worker
 * 2. Vider automatiquement le cache
 * 3. Notifier l'utilisateur des nouvelles versions
 * 4. Recharger automatiquement si nécessaire
 */

const fs = require('fs');
const path = require('path');

console.log('🔄 DIAGNOSTIC DU CACHE PWA ET MISES À JOUR');
console.log('='.repeat(60));

function checkServiceWorker() {
    console.log('\n📋 ANALYSE DU SERVICE WORKER');
    console.log('-'.repeat(35));

    const swPath = 'public/sw.js';

    if (!fs.existsSync(swPath)) {
        console.log('❌ Service Worker non trouvé');
        return;
    }

    const content = fs.readFileSync(swPath, 'utf8');

    // Vérifier la stratégie de cache
    const hasNetworkFirst = content.includes('NetworkFirst') || content.includes('network-first');
    const hasCacheFirst = content.includes('CacheFirst') || content.includes('cache-first');
    const hasStaleWhileRevalidate = content.includes('StaleWhileRevalidate');

    console.log(`${hasNetworkFirst ? '✅' : '❌'} Stratégie NetworkFirst détectée`);
    console.log(`${hasCacheFirst ? '⚠️' : '✅'} Stratégie CacheFirst ${hasCacheFirst ? '(problématique pour les mises à jour)' : ''}`);
    console.log(`${hasStaleWhileRevalidate ? '✅' : '❌'} Stratégie StaleWhileRevalidate détectée`);

    // Vérifier la gestion des versions
    const hasVersioning = content.includes('CACHE_VERSION') || content.includes('version');
    console.log(`${hasVersioning ? '✅' : '❌'} Gestion des versions détectée`);

    // Vérifier les événements de mise à jour
    const hasUpdateEvent = content.includes('message') && content.includes('skipWaiting');
    console.log(`${hasUpdateEvent ? '✅' : '❌'} Gestion des événements de mise à jour`);
}

function checkManifest() {
    console.log('\n📱 ANALYSE DU MANIFEST PWA');
    console.log('-'.repeat(30));

    const manifestPath = 'public/manifest.json';

    if (!fs.existsSync(manifestPath)) {
        console.log('❌ Manifest PWA non trouvé');
        return;
    }

    const content = fs.readFileSync(manifestPath, 'utf8');
    const manifest = JSON.parse(content);

    console.log(`✅ Nom: ${manifest.name || manifest.short_name}`);
    console.log(`${manifest.start_url ? '✅' : '❌'} Start URL: ${manifest.start_url || 'Non définie'}`);
    console.log(`${manifest.scope ? '✅' : '❌'} Scope: ${manifest.scope || 'Non défini'}`);

    // Vérifier la stratégie de cache dans le manifest
    if (manifest.cache_strategy) {
        console.log(`⚠️  Stratégie de cache définie dans le manifest: ${manifest.cache_strategy}`);
    }
}

function checkServiceWorkerRegistration() {
    console.log('\n🔧 ANALYSE DE L\'ENREGISTREMENT SW');
    console.log('-'.repeat(40));

    const registrationPath = 'src/components/ServiceWorkerRegistration.tsx';

    if (!fs.existsSync(registrationPath)) {
        console.log('❌ Composant d\'enregistrement SW non trouvé');
        return;
    }

    const content = fs.readFileSync(registrationPath, 'utf8');

    // Vérifier les options d'enregistrement
    const hasUpdateViaCache = content.includes('updateViaCache');
    const hasScope = content.includes('scope:');
    const hasUpdateFound = content.includes('updatefound');
    const hasControllerChange = content.includes('controllerchange');

    console.log(`${hasUpdateViaCache ? '✅' : '❌'} Option updateViaCache configurée`);
    console.log(`${hasScope ? '✅' : '❌'} Scope personnalisé défini`);
    console.log(`${hasUpdateFound ? '✅' : '❌'} Gestion de l'événement updatefound`);
    console.log(`${hasControllerChange ? '✅' : '❌'} Gestion du changement de contrôleur`);

    // Vérifier le rechargement automatique
    const hasAutoReload = content.includes('window.location.reload') || content.includes('location.reload');
    console.log(`${hasAutoReload ? '⚠️' : '❌'} Rechargement automatique ${hasAutoReload ? '(peut être agressif)' : 'non détecté'}`);
}

function checkNextConfig() {
    console.log('\n⚙️  ANALYSE DE LA CONFIGURATION NEXT.JS');
    console.log('-'.repeat(45));

    const configPaths = ['next.config.js', 'next.config.ts'];
    let configFound = false;

    for (const configPath of configPaths) {
        if (fs.existsSync(configPath)) {
            configFound = true;
            const content = fs.readFileSync(configPath, 'utf8');

            console.log(`✅ Configuration trouvée: ${configPath}`);

            // Vérifier les headers de cache
            const hasHeaders = content.includes('headers()');
            const hasCacheControl = content.includes('Cache-Control');

            console.log(`${hasHeaders ? '✅' : '❌'} Headers personnalisés configurés`);
            console.log(`${hasCacheControl ? '✅' : '❌'} Cache-Control headers définis`);

            break;
        }
    }

    if (!configFound) {
        console.log('❌ Aucune configuration Next.js trouvée');
    }
}

function generateCacheBustingSolution() {
    console.log('\n💡 SOLUTIONS POUR LE CACHE BUSTING');
    console.log('-'.repeat(40));

    console.log('🎯 Problèmes détectés :');
    console.log('   • Les utilisateurs doivent faire Ctrl+F5');
    console.log('   • Le cache n\'est pas vidé automatiquement');
    console.log('   • Pas de notification de mise à jour');

    console.log('\n🛠️ Solutions recommandées :');
    console.log('   1. Modifier le Service Worker pour forcer les mises à jour');
    console.log('   2. Ajouter un mécanisme de détection de version');
    console.log('   3. Implémenter un rechargement intelligent');
    console.log('   4. Configurer les headers Cache-Control');
    console.log('   5. Ajouter une notification utilisateur');

    console.log('\n📋 Plan d\'action :');
    console.log('   Étape 1: Modifier public/sw.js');
    console.log('   Étape 2: Améliorer ServiceWorkerRegistration.tsx');
    console.log('   Étape 3: Configurer next.config.js');
    console.log('   Étape 4: Ajouter un composant UpdateNotification');
    console.log('   Étape 5: Tester sur mobile et desktop');
}

function checkCurrentCacheStrategy() {
    console.log('\n🔍 STRATÉGIE DE CACHE ACTUELLE');
    console.log('-'.repeat(35));

    // Vérifier les patterns de cache dans SW
    const swPath = 'public/sw.js';
    if (fs.existsSync(swPath)) {
        const content = fs.readFileSync(swPath, 'utf8');

        if (content.includes('_app-static')) {
            console.log('📦 Cache détecté pour: Assets statiques Next.js');
        }
        if (content.includes('api/')) {
            console.log('🌐 Cache détecté pour: Routes API');
        }
        if (content.includes('.js') || content.includes('.css')) {
            console.log('📄 Cache détecté pour: Fichiers JS/CSS');
        }
        if (content.includes('.png') || content.includes('.jpg') || content.includes('.svg')) {
            console.log('🖼️ Cache détecté pour: Images');
        }
    }
}

// Exécution du diagnostic
console.log(`📅 Diagnostic exécuté le: ${new Date().toLocaleString()}`);

checkServiceWorker();
checkManifest();
checkServiceWorkerRegistration();
checkNextConfig();
checkCurrentCacheStrategy();
generateCacheBustingSolution();

console.log('\n' + '='.repeat(60));
console.log('🎯 RÉSUMÉ : Le cache PWA empêche les mises à jour automatiques');
console.log('💡 SOLUTION : Implémenter un système de cache busting intelligent');
console.log('🔄 OBJECTIF : Mise à jour transparente sans action utilisateur');
console.log('='.repeat(60));

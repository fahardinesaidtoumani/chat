/**
 * Détecteur de mise à jour automatique - Version publique
 */

console.log('🔍 Détecteur de mise à jour initialisé');

let lastKnownHash = null;
let checkInterval = null;

async function checkForUpdates() {
    try {
        console.log('🔍 Vérification des mises à jour...');

        const response = await fetch('/api/version?' + Date.now(), {
            cache: 'no-cache',
            headers: {
                'Cache-Control': 'no-cache'
            }
        });

        if (!response.ok) {
            console.warn('⚠️ Erreur HTTP lors de la vérification de version:', response.status);
            return;
        }

        const data = await response.json();
        const currentHash = data.hash || data.version || 'unknown';

        console.log('📊 Version actuelle:', currentHash);

        if (lastKnownHash && lastKnownHash !== currentHash && currentHash !== 'unknown') {
            console.log('🆕 Nouvelle version détectée!', {
                ancienne: lastKnownHash,
                nouvelle: currentHash
            });

            // Arrêter les vérifications
            if (checkInterval) {
                clearInterval(checkInterval);
            }

            // Notifier l'utilisateur
            if (window.showUpdateNotification) {
                window.showUpdateNotification();
            } else {
                // Fallback : forcer la mise à jour automatiquement
                console.log('🔄 Mise à jour automatique en cours...');
                setTimeout(() => {
                    if (window.forceAppUpdate) {
                        window.forceAppUpdate();
                    } else {
                        window.location.reload();
                    }
                }, 2000);
            }

            return;
        }

        if (currentHash !== 'unknown') {
            lastKnownHash = currentHash;
        }
        console.log('✅ Pas de nouvelle version');

    } catch (error) {
        console.warn('⚠️ Erreur lors de la vérification de version:', error);
    }
} function startUpdateDetection() {
    console.log('🚀 Démarrage de la détection automatique de mise à jour');

    // Première vérification après 10 secondes
    setTimeout(checkForUpdates, 10000);

    // Puis vérifier toutes les 30 secondes
    checkInterval = setInterval(checkForUpdates, 30000);
}

function stopUpdateDetection() {
    if (checkInterval) {
        clearInterval(checkInterval);
        checkInterval = null;
        console.log('🛑 Détection de mise à jour arrêtée');
    }
}

// Exposer les fonctions globalement
window.checkForUpdates = checkForUpdates;
window.startUpdateDetection = startUpdateDetection;
window.stopUpdateDetection = stopUpdateDetection;

// Démarrer automatiquement quand la page est chargée
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startUpdateDetection);
} else {
    startUpdateDetection();
}

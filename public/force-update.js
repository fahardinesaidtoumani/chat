/**
 * Script pour forcer la mise à jour de l'application et nettoyer tous les caches
 */

console.log('🔄 Démarrage du nettoyage de cache et mise à jour forcée...');

async function forceAppUpdate() {
    try {
        // 1. Désinscrire tous les service workers
        if ('serviceWorker' in navigator) {
            console.log('📱 Nettoyage des Service Workers...');
            const registrations = await navigator.serviceWorker.getRegistrations();
            for (const registration of registrations) {
                await registration.unregister();
                console.log('🗑️ SW désinscrit:', registration.scope);
            }
        }

        // 2. Nettoyer tous les caches
        if ('caches' in window) {
            console.log('🧹 Nettoyage de tous les caches...');
            const cacheNames = await caches.keys();
            await Promise.all(
                cacheNames.map(cacheName => {
                    console.log('🗑️ Suppression du cache:', cacheName);
                    return caches.delete(cacheName);
                })
            );
        }

        // 3. Nettoyer le localStorage et sessionStorage
        console.log('🧹 Nettoyage du storage...');
        localStorage.clear();
        sessionStorage.clear();

        // 4. Ajouter un timestamp pour forcer le rechargement
        const timestamp = Date.now();
        const currentUrl = new URL(window.location.href);
        currentUrl.searchParams.set('_update', timestamp.toString());

        console.log('✅ Nettoyage terminé, rechargement...');

        // 5. Recharger avec la nouvelle URL
        window.location.href = currentUrl.toString();

    } catch (error) {
        console.error('❌ Erreur lors du nettoyage:', error);
        // Fallback : rechargement simple
        window.location.reload(true);
    }
}

// Fonction globale accessible depuis la console
window.forceAppUpdate = forceAppUpdate;

// Auto-exécution si le paramètre force-update est présent
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.has('force-update')) {
    console.log('🚀 Force update détecté dans l\'URL');
    forceAppUpdate();
}

// Exposer une fonction pour forcer la mise à jour depuis n'importe où
window.clearCacheAndReload = forceAppUpdate;

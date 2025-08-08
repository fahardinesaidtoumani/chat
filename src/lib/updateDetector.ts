/**
 * Détecteur de mise à jour automatique basé sur les hash de fichiers
 */

let lastKnownHash: string | null = null;

export function setupAutoUpdateDetection() {
    if (typeof window === 'undefined') return;

    // Vérifier toutes les 30 secondes
    const checkInterval = setInterval(async () => {
        try {
            // Fetch un petit fichier qui change à chaque build (comme un manifest ou version)
            const response = await fetch('/api/version?' + Date.now(), {
                cache: 'no-cache',
                headers: {
                    'Cache-Control': 'no-cache'
                }
            });

            if (response.ok) {
                const data = await response.json();
                const currentHash = data.hash || data.version;

                if (lastKnownHash && lastKnownHash !== currentHash) {
                    console.log('🆕 Nouvelle version détectée!', {
                        ancienne: lastKnownHash,
                        nouvelle: currentHash
                    });

                    // Forcer la mise à jour
                    if ((window as any).forceAppUpdate) {
                        (window as any).forceAppUpdate();
                    } else {
                        window.location.reload();
                    }

                    return; // Arrêter le polling
                }

                lastKnownHash = currentHash;
            }
        } catch (error) {
            console.warn('⚠️ Erreur lors de la vérification de version:', error);
        }
    }, 30000); // Vérifier toutes les 30 secondes

    // Nettoyer l'intervalle au démontage
    return () => clearInterval(checkInterval);
}

// Démarrer automatiquement
if (typeof window !== 'undefined') {
    // Attendre que la page soit chargée
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setupAutoUpdateDetection);
    } else {
        setupAutoUpdateDetection();
    }
}

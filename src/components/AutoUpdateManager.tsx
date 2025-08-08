'use client';

import { useEffect, useState } from 'react';

export default function AutoUpdateManager() {
    // DÉSACTIVER COMPLÈTEMENT EN DEV
    if (process.env.NODE_ENV === 'development') {
        console.log('[AutoUpdate] Mode développement - Mise à jour automatique désactivée');
        return null;
    }

    const [updateInfo, setUpdateInfo] = useState({ hasUpdate: false });
    const [isUpdating, setIsUpdating] = useState(false);

    useEffect(() => {
        // Vérifier si on est dans un navigateur
        if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
            return;
        }

        let registration: ServiceWorkerRegistration | null = null;

        // Fonction pour forcer la mise à jour COMPLÈTE
        const forceUpdate = async () => {
            console.log('[AutoUpdate] 🔄 Forçage COMPLET de la mise à jour...');
            setIsUpdating(true);

            try {
                // 1. Désinscrire tous les service workers
                if ('serviceWorker' in navigator) {
                    const registrations = await navigator.serviceWorker.getRegistrations();
                    for (const registration of registrations) {
                        await registration.unregister();
                        console.log('[AutoUpdate] 🗑️ SW désinscrit:', registration.scope);
                    }
                }

                // 2. Nettoyer TOUS les caches
                if ('caches' in window) {
                    const cacheNames = await caches.keys();
                    await Promise.all(
                        cacheNames.map(cacheName => {
                            console.log('[AutoUpdate] 🗑️ Suppression cache:', cacheName);
                            return caches.delete(cacheName);
                        })
                    );
                }

                // 3. Forcer le rechargement avec timestamp pour éviter le cache
                const timestamp = Date.now();
                const url = new URL(window.location.href);
                url.searchParams.set('_cache_bust', timestamp.toString());

                console.log('[AutoUpdate] ✅ Rechargement forcé...');
                window.location.href = url.toString();

            } catch (error) {
                console.error('[AutoUpdate] ❌ Erreur lors de la mise à jour:', error);
                // Fallback : rechargement dur
                window.location.reload();
            }
        };

        // Gestionnaire des messages du Service Worker
        const handleSWMessage = (event: MessageEvent) => {
            console.log('[AutoUpdate] 📨 Message SW reçu:', event.data);

            if (event.data.type === 'SW_UPDATED') {
                console.log('[AutoUpdate] ✨ Nouvelle version détectée:', event.data.version);
                setUpdateInfo({
                    hasUpdate: true,
                    isForced: true
                });

                // Forcer la mise à jour automatiquement après 2 secondes
                setTimeout(forceUpdate, 2000);
            }
        };

        // Fonction pour enregistrer et gérer le SW
        const setupServiceWorker = async () => {
            try {
                registration = await navigator.serviceWorker.register('/sw.js', {
                    scope: '/',
                    updateViaCache: 'none' // Ne jamais utiliser le cache pour le SW lui-même
                });

                console.log('[AutoUpdate] ✅ SW enregistré:', registration);

                // Ajouter le listener pour les messages
                navigator.serviceWorker.addEventListener('message', handleSWMessage);

                // Vérifier immédiatement s'il y a des mises à jour
                registration.addEventListener('updatefound', () => {
                    console.log('[AutoUpdate] 🔍 Mise à jour trouvée');

                    const installingWorker = registration!.installing;
                    if (installingWorker) {
                        installingWorker.addEventListener('statechange', () => {
                            console.log('[AutoUpdate] 📊 État SW:', installingWorker.state);

                            if (installingWorker.state === 'installed') {
                                if (navigator.serviceWorker.controller) {
                                    // Nouvelle version disponible
                                    console.log('[AutoUpdate] 🆕 Nouvelle version prête');
                                    setUpdateInfo({
                                        hasUpdate: true,
                                        isForced: true
                                    });

                                    // Forcer le nouveau SW à prendre le contrôle
                                    installingWorker.postMessage({ type: 'SKIP_WAITING' });
                                } else {
                                    // Premier chargement
                                    console.log('[AutoUpdate] 🎉 SW installé pour la première fois');
                                }
                            }
                        });
                    }
                });

                // Gérer les changements de contrôleur
                navigator.serviceWorker.addEventListener('controllerchange', () => {
                    console.log('[AutoUpdate] 🔄 Contrôleur SW changé, rechargement...');

                    // Nouveau SW a pris le contrôle, recharger
                    if (!isUpdating) {
                        forceUpdate();
                    }
                });

                // Vérifier périodiquement les mises à jour (toutes les 30 secondes)
                const checkForUpdates = () => {
                    registration?.update().catch(err => {
                        console.log('[AutoUpdate] ⚠️ Erreur vérification mise à jour:', err);
                    });
                };

                // Vérification immédiate puis périodique
                checkForUpdates();
                const updateInterval = setInterval(checkForUpdates, 30000); // 30 secondes

                // Détecter les changements de visibilité pour vérifier les mises à jour
                const handleVisibilityChange = () => {
                    if (!document.hidden) {
                        console.log('[AutoUpdate] 👁️ Page redevenue visible, vérification mise à jour');
                        checkForUpdates();
                    }
                };

                document.addEventListener('visibilitychange', handleVisibilityChange);

                // Nettoyage des intervals et listeners
                return () => {
                    clearInterval(updateInterval);
                    document.removeEventListener('visibilitychange', handleVisibilityChange);
                };

            } catch (error) {
                console.error('[AutoUpdate] ❌ Erreur SW:', error);
            }
        };

        // Initialiser le SW
        const cleanup = setupServiceWorker();

        // Nettoyage
        return () => {
            if (registration) {
                navigator.serviceWorker.removeEventListener('message', handleSWMessage);
            }
            cleanup?.then(cleanupFn => cleanupFn?.());
        };
    }, [isUpdating]);

    // Affichage conditionnel du status de mise à jour
    if (isUpdating) {
        return (
            <div className="fixed top-4 right-4 z-50 bg-blue-500 text-white px-4 py-2 rounded-lg shadow-lg">
                <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Mise à jour en cours...</span>
                </div>
            </div>
        );
    }

    if (updateInfo.hasUpdate && updateInfo.isForced) {
        return (
            <div className="fixed top-4 right-4 z-50 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg">
                <div className="flex items-center space-x-2">
                    <span>✨</span>
                    <span>Nouvelle version détectée!</span>
                </div>
            </div>
        );
    }

    return null; // Pas d'affichage par défaut
}

// Hook personnalisé pour utiliser la logique de mise à jour
export function useAutoUpdate() {
    const [hasUpdate, setHasUpdate] = useState(false);
    const [isUpdating, setIsUpdating] = useState(false);

    const forceUpdate = () => {
        setIsUpdating(true);

        // Vider tous les caches
        if (typeof window !== 'undefined' && 'caches' in window) {
            caches.keys().then(names => {
                Promise.all(
                    names.map(name => caches.delete(name))
                ).then(() => {
                    console.log('[AutoUpdate] 🧹 Tous les caches vidés');
                    if (typeof window !== 'undefined') {
                        (window as any).location.reload();
                    }
                });
            });
        } else if (typeof window !== 'undefined') {
            (window as any).location.reload();
        }
    };

    return {
        hasUpdate,
        isUpdating,
        forceUpdate
    };
}

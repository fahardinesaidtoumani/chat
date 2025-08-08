'use client';

import { useState, useEffect } from 'react';
import { useNotificationManager } from '@/hooks/useNotificationManager';
import { BellIcon, XMarkIcon } from '@heroicons/react/24/outline';

/**
 * Popup pour demander l'activation des notifications push
 * Ne s'affiche plus automatiquement, mais uniquement quand l'utilisateur
 * se reconnecte si les notifications ne sont pas activées ou refusées
 */

// Fonction globale pour afficher manuellement la demande
export function showNotificationPrompt() {
    // Vérification de l'authentification avant d'afficher le prompt
    if (typeof window !== 'undefined') {
        const userId = localStorage.getItem('userId');
        if (!userId) {
            console.log("[Notif Debug] Tentative d'affichage du prompt sans authentification, ignorée");
            return;
        }
    }

    // On supprime le flag de rejet pour cette session
    sessionStorage.removeItem('notification-prompt-dismissed');
    // On force la reconnexion
    sessionStorage.setItem('has-reconnected', 'true');
    // On force le rechargement du composant
    window.dispatchEvent(new Event('show-notification-prompt'));
}

export default function NotificationPrompt() {
    const {
        isSupported,
        permission,
        isSubscribed,
        subscribe,
        isLoading,
        refresh
    } = useNotificationManager();

    const [isVisible, setIsVisible] = useState(false);
    const [isDismissed, setIsDismissed] = useState(false);
    const [isUserAuthenticated, setIsUserAuthenticated] = useState(false);

    // Vérifier l'authentification
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const userId = localStorage.getItem('userId');
            setIsUserAuthenticated(!!userId);
        }
    }, []);


    // Rafraîchir l'état des notifications au chargement
    useEffect(() => {
        if (refresh) {
            refresh();
        }
    }, [refresh]);    // Ne plus afficher automatiquement, on stockera l'état dans localStorage
    useEffect(() => {
        if (typeof window !== 'undefined') {
            // Vérifier l'authentification à nouveau (pour être sûr)
            const userId = localStorage.getItem('userId');
            if (!userId) {
                console.log("[Notif Debug] Utilisateur non authentifié, prompt ignoré");
                setIsVisible(false);
                return;
            }

            const notificationStatus = localStorage.getItem('notification-status');
            const promptDismissed = sessionStorage.getItem('notification-prompt-dismissed');

            // Vérifier la permission réelle du navigateur
            const realPermission = 'Notification' in window ? Notification.permission : 'default';

            console.log("[Notif Debug] État des notifications:", {
                permission,
                realPermission,
                isSupported,
                isSubscribed,
                isDismissed,
                notificationStatus,
                promptDismissed,
                isUserAuthenticated
            });

            // Cas spécial : permission accordée mais pas encore abonné
            const needsSubscription =
                isSupported &&
                realPermission === 'granted' &&
                !isSubscribed;

            // Si la permission réelle est 'granted' mais localStorage dit 'dismissed', 
            // c'est que l'utilisateur a réautorisé -> ignorer le localStorage
            const shouldIgnoreLocalStorageDismissed =
                realPermission === 'granted' && notificationStatus === 'dismissed';

            // Ne pas afficher si :
            // 1. L'utilisateur a déjà accordé les permissions ET est abonné
            // 2. L'utilisateur a déjà refusé/rejeté (dismissed) ET n'a pas réautorisé
            // 3. Le prompt a déjà été rejeté dans cette session (sauf si réautorisé)
            // 4. Permission réellement refusée par le navigateur
            const userAlreadyDecided =
                (notificationStatus === 'granted' && isSubscribed) ||
                (notificationStatus === 'dismissed' && !shouldIgnoreLocalStorageDismissed) ||
                (promptDismissed === 'true' && !shouldIgnoreLocalStorageDismissed) ||
                realPermission === 'denied';

            // Afficher si :
            // 0. L'utilisateur est authentifié (condition obligatoire)
            // 1. Supporté et pas encore décidé et pas encore abonné, OU
            // 2. Permission accordée mais pas encore abonné (pour finaliser l'abonnement)
            const shouldShow = isUserAuthenticated && (
                (isSupported && (!userAlreadyDecided && !isSubscribed)) || needsSubscription
            );

            console.log("[Notif Debug] Condition d'affichage:", {
                isSupported,
                userAlreadyDecided,
                isSubscribed,
                needsSubscription,
                shouldIgnoreLocalStorageDismissed,
                shouldShow
            });

            // Délai court pour une meilleure UX
            const timer = setTimeout(() => {
                console.log("[Notif Debug] Affichage du prompt:", shouldShow);
                if (needsSubscription) {
                    console.log("[Notif Debug] 🔄 Affichage pour finaliser l'abonnement");
                }
                if (shouldIgnoreLocalStorageDismissed) {
                    console.log("[Notif Debug] 🔄 Ignore localStorage 'dismissed' car permission réellement accordée");
                    // Mettre à jour le localStorage pour refléter la réalité
                    localStorage.setItem('notification-status', 'granted');
                }
                setIsVisible(shouldShow);
            }, 1000);

            return () => clearTimeout(timer);
        }
    }, [isSupported, isSubscribed, permission, isDismissed, isUserAuthenticated]);

    const handleActivate = async () => {
        try {
            console.log("[Notif Debug] 🚀 DÉBUT de l'activation des notifications");
            console.log("[Notif Debug] État actuel:", {
                isSupported,
                permission,
                isSubscribed,
                isLoading
            });

            // Vérifier la permission réelle du navigateur avant de commencer
            const realPermission = 'Notification' in window ? Notification.permission : 'default';
            console.log("[Notif Debug] Permission réelle du navigateur:", realPermission);

            // FORCER la demande de permission si elle n'est pas accordée
            if (realPermission !== 'granted') {
                console.log("[Notif Debug] 🔔 Permission pas encore accordée, demande FORCÉE...");
                try {
                    const newPermission = await Notification.requestPermission();
                    console.log("[Notif Debug] 📣 Résultat de la demande forcée:", newPermission);

                    if (newPermission !== 'granted') {
                        console.log("[Notif Debug] ❌ Permission refusée par l'utilisateur");
                        alert("Les notifications ont été refusées. Vous pouvez les réactiver dans les paramètres de votre navigateur.");
                        return;
                    }

                    console.log("[Notif Debug] ✅ Permission accordée ! Continuons...");
                } catch (directError: any) {
                    console.error("[Notif Debug] Erreur demande directe:", directError);
                    alert("Erreur lors de la demande de permission: " + (directError.message || "Erreur inconnue"));
                    return;
                }
            }

            console.log("[Notif Debug] 🔄 Appel du gestionnaire centralisé...");

            // Maintenant utiliser le gestionnaire centralisé
            const success = await subscribe();

            console.log("[Notif Debug] 📊 Résultat du gestionnaire:", success);

            if (success) {
                console.log("[Notif Debug] ✅ Activation réussie via le gestionnaire centralisé");
                localStorage.setItem('notification-status', 'granted');
                setIsVisible(false);

                // Rafraîchir l'état
                if (refresh) {
                    refresh();
                }

                // Optionnel : envoyer une notification de test
                try {
                    const userId = localStorage.getItem('userId');
                    const testResponse = await fetch('/api/notifications/test', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'x-user-id': userId || ''
                        },
                    });
                    if (testResponse.ok) {
                        console.log("[Notif Debug] 🎉 Notification de test envoyée");
                    } else {
                        console.log("[Notif Debug] Test notification échoué, status:", testResponse.status);
                    }
                } catch (testError) {
                    console.log("[Notif Debug] Test notification échoué:", testError);
                }

            } else {
                console.error("[Notif Debug] ❌ Échec de l'activation");
                alert("Échec de l'activation des notifications. Veuillez réessayer.");
            }
        } catch (err: any) {
            console.error("[Notif Debug] 💥 ERREUR lors de l'activation:", err);
            alert("Erreur lors de l'activation des notifications: " + (err.message || "Erreur inconnue"));
        }
    }; const handleDismiss = () => {
        console.log("[Notif Debug] Demande de notification rejetée");

        // Se souvenir du choix de façon permanente
        localStorage.setItem('notification-status', 'dismissed');

        // Et pour cette session aussi
        sessionStorage.setItem('notification-prompt-dismissed', 'true');

        // Fermer la fenêtre
        setIsVisible(false);
        setIsDismissed(true);
    };

    // Vérifier les préférences de l'utilisateur
    useEffect(() => {
        if (typeof window !== 'undefined') {
            // Marquer que l'utilisateur vient de se connecter/recharger la page
            sessionStorage.setItem('has-reconnected', 'true');

            // SEULEMENT POUR DEBUG INITIAL - décommentez pour réinitialiser
            // localStorage.removeItem('notification-status');
            // sessionStorage.removeItem('notification-prompt-dismissed');

            console.log("[Notif Debug] Initialisation, statut notifications:", {
                localStorage: localStorage.getItem('notification-status'),
                sessionStorage: sessionStorage.getItem('notification-prompt-dismissed')
            });
        }
    }, []);

    // Écouter l'événement pour afficher manuellement
    useEffect(() => {
        const handleShowPrompt = () => {
            console.log("[Notif Debug] Événement de forçage reçu");
            setIsDismissed(false);
            setIsVisible(true);
        };

        const handleForcePrompt = () => {
            console.log("[Notif Debug] Événement force-notification-prompt reçu");
            setIsDismissed(false);
            setIsVisible(true);
        };

        window.addEventListener('show-notification-prompt', handleShowPrompt);
        window.addEventListener('force-notification-prompt', handleForcePrompt);

        return () => {
            window.removeEventListener('show-notification-prompt', handleShowPrompt);
            window.removeEventListener('force-notification-prompt', handleForcePrompt);
        };
    }, []);

    if (!isVisible) return null;

    // Déterminer le type de message selon le contexte
    const isPermissionGranted = permission === 'granted';
    const needsSubscription = isPermissionGranted && !isSubscribed;

    return (
        <>
            {/* Overlay sombre */}
            <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                {/* Modal */}
                <div className="glass-panel max-w-md w-full p-6 animate-in fade-in slide-in-from-bottom-5">
                    {/* En-tête */}
                    <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                            <div className={`w-12 h-12 ${needsSubscription ? 'bg-green-500' : 'bg-blue-500'} rounded-full flex items-center justify-center`}>
                                <BellIcon className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900">
                                    {needsSubscription ? 'Finaliser les notifications' : 'Activer les notifications'}
                                </h3>
                                <p className="text-sm text-gray-600">
                                    {needsSubscription ? 'Configuration presque terminée !' : 'Ne ratez aucun message !'}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={handleDismiss}
                            className="text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            <XMarkIcon className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Description */}
                    <div className="mb-6">
                        {needsSubscription ? (
                            <div>
                                <p className="text-gray-700 text-sm mb-3">
                                    Vous avez autorisé les notifications ! Il ne reste plus qu'à
                                    finaliser la configuration pour recevoir vos messages.
                                </p>
                                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                                    <h4 className="text-sm font-medium text-green-900 mb-2">
                                        🎯 Dernière étape :
                                    </h4>
                                    <ul className="text-xs text-green-800 space-y-1">
                                        <li>• Création de votre abonnement sécurisé</li>
                                        <li>• Configuration du canal de notifications</li>
                                        <li>• Test de fonctionnement</li>
                                    </ul>
                                </div>
                            </div>
                        ) : (
                            <div>
                                <p className="text-gray-700 text-sm mb-3">
                                    Activez les notifications push pour recevoir vos messages même
                                    quand l'application est fermée.
                                </p>
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                                    <h4 className="text-sm font-medium text-blue-900 mb-2">
                                        ✨ Avantages :
                                    </h4>
                                    <ul className="text-xs text-blue-800 space-y-1">
                                        <li>• Notifications instantanées des nouveaux messages</li>
                                        <li>• Fonctionne même si l'app est fermée</li>
                                        <li>• Actions rapides (voir, répondre)</li>
                                        <li>• Vous pouvez désactiver à tout moment</li>
                                    </ul>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Boutons d'action */}
                    <div className="flex space-x-3">
                        <button
                            onClick={handleActivate}
                            disabled={isLoading}
                            className={`flex-1 px-4 py-3 ${needsSubscription ? 'bg-green-500 hover:bg-green-600' : 'bg-blue-500 hover:bg-blue-600'} text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2`}
                        >
                            {isLoading ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    <span>{needsSubscription ? 'Finalisation...' : 'Activation...'}</span>
                                </>
                            ) : (
                                <>
                                    <BellIcon className="w-5 h-5" />
                                    <span>{needsSubscription ? 'Finaliser' : 'Activer'}</span>
                                </>
                            )}
                        </button>
                        <button
                            onClick={handleDismiss}
                            className="px-4 py-3 border border-gray-300 hover:border-gray-400 text-gray-700 hover:text-gray-900 rounded-lg font-medium transition-colors"
                        >
                            Plus tard
                        </button>
                    </div>

                    {/* Note sur la sécurité */}
                    <p className="text-xs text-gray-500 mt-4 text-center">
                        🔒 Vos données restent privées et sécurisées
                    </p>
                </div>
            </div>
        </>
    );
}

'use client';

import { useState, useEffect, useCallback } from 'react';

/**
 * Hook pour gérer les notifications push côté client
 * Gère l'abonnement, la désabonnement et l'état des notifications
 */

export interface PushSubscriptionState {
    isSupported: boolean;
    permission: NotificationPermission;
    isSubscribed: boolean;
    isLoading: boolean;
    error: string | null;
    subscription: PushSubscription | null;
}

export function usePushNotifications() {
    const [state, setState] = useState<PushSubscriptionState>({
        isSupported: false,
        permission: 'default',
        isSubscribed: false,
        isLoading: false,
        error: null,
        subscription: null,
    });

    // Flag pour éviter les auto-abonnements multiples
    const [autoSubscriptionAttempted, setAutoSubscriptionAttempted] = useState(false);
    // Flag pour éviter les appels multiples du hook
    const [isInitialized, setIsInitialized] = useState(false);

    /**
     * Vérifie le support des notifications push et synchronise avec le localStorage
     */
    const checkSupport = useCallback(() => {
        // Éviter les appels multiples pendant l'initialisation
        if (isInitialized && state.isSupported !== false) {
            return state.isSupported;
        }

        const serviceWorkerSupport = 'serviceWorker' in navigator;
        const pushManagerSupport = 'PushManager' in window;
        const notificationSupport = 'Notification' in window;
        const isSupported = serviceWorkerSupport && pushManagerSupport && notificationSupport;

        // Logs seulement si l'état change ou en debug
        const prevSupported = state.isSupported;
        if (!prevSupported || prevSupported !== isSupported) {
            console.log("[Push Debug] Support des notifications:", {
                serviceWorker: serviceWorkerSupport,
                pushManager: pushManagerSupport,
                notification: notificationSupport,
                isSupported
            });
        }

        if (!serviceWorkerSupport) {
            console.error("[Push Debug] Service Worker non supporté par ce navigateur");
        }
        if (!pushManagerSupport) {
            console.error("[Push Debug] Push Manager non supporté par ce navigateur");
        }
        if (!notificationSupport) {
            console.error("[Push Debug] Notification API non supportée par ce navigateur");
        }

        // Synchroniser l'état avec localStorage si notifications supportées
        let currentPermission = 'default' as NotificationPermission;
        if (isSupported && notificationSupport) {
            currentPermission = Notification.permission;

            // Synchronisation automatique localStorage <-> permission réelle
            const storedStatus = localStorage.getItem('notification-status');
            if (currentPermission === 'granted' && storedStatus !== 'granted') {
                console.log("[Push Debug] 🔄 Synchronisation: permission granted détectée, mise à jour localStorage");
                localStorage.setItem('notification-status', 'granted');
                sessionStorage.removeItem('notification-prompt-dismissed');
            } else if (currentPermission === 'denied' && storedStatus === 'granted') {
                console.log("[Push Debug] 🔄 Synchronisation: permission révoquée détectée, mise à jour localStorage");
                localStorage.setItem('notification-status', 'denied');
            }
        }

        setState(prev => ({
            ...prev,
            isSupported,
            permission: currentPermission,
        }));

        return isSupported;
    }, [isInitialized, state.isSupported]);

    /**
     * Récupère l'abonnement push existant
     */
    const getExistingSubscription = useCallback(async (): Promise<PushSubscription | null> => {
        try {
            if (!checkSupport()) return null;

            const registration = await navigator.serviceWorker.ready;
            if (!isInitialized) {
                console.log("[Push Debug] Service Worker prêt:", registration);
            }

            const subscription = await registration.pushManager.getSubscription();
            if (!isInitialized) {
                console.log("[Push Debug] Abonnement existant:", subscription ? "Oui" : "Non");
            }

            if (subscription && !isInitialized) {
                console.log("[Push Debug] Détails abonnement:", {
                    endpoint: subscription.endpoint.substring(0, 50) + "...",
                    expirationTime: subscription.expirationTime
                });
            }

            setState(prev => ({
                ...prev,
                subscription,
                isSubscribed: !!subscription,
            }));

            // Log seulement si l'état change
            if (!!subscription !== state.isSubscribed && !isInitialized) {
                console.log("[Push Debug] État d'abonnement mis à jour:", {
                    wasSubscribed: state.isSubscribed,
                    nowSubscribed: !!subscription,
                    hasSubscription: !!subscription
                });
            }

            return subscription;
        } catch (error) {
            console.error('Erreur lors de la récupération de l\'abonnement:', error);
            setState(prev => ({
                ...prev,
                error: 'Impossible de récupérer l\'abonnement existant',
            }));
            return null;
        }
    }, [checkSupport, isInitialized, state.isSubscribed]);

    /**
     * Demande la permission pour les notifications
     */
    const requestPermission = useCallback(async (): Promise<NotificationPermission> => {
        try {
            if (!checkSupport()) {
                setState(prev => ({
                    ...prev,
                    error: 'Les notifications push ne sont pas supportées',
                }));
                return 'denied';
            }

            const permission = await Notification.requestPermission();

            setState(prev => ({
                ...prev,
                permission,
                error: permission === 'denied'
                    ? 'Permission refusée pour les notifications'
                    : null,
            }));

            // Stocker la décision de l'utilisateur
            if (typeof window !== 'undefined') {
                localStorage.setItem('notification-status', permission);
            }

            return permission;
        } catch (error) {
            console.error('Erreur lors de la demande de permission:', error);
            setState(prev => ({
                ...prev,
                permission: 'denied',
                error: 'Erreur lors de la demande de permission',
            }));
            return 'denied';
        }
    }, [checkSupport]);

    /**
     * S'abonne aux notifications push
     */
    const subscribe = useCallback(async (): Promise<boolean> => {
        try {
            // Éviter les abonnements multiples si déjà en cours
            if (state.isLoading) {
                console.log("[Push Debug] ⏸️ Abonnement déjà en cours, ignoré");
                return false;
            }

            // Vérifier d'abord s'il existe déjà un abonnement
            const existingSubscription = await getExistingSubscription();
            if (existingSubscription) {
                console.log("[Push Debug] ⏸️ Abonnement existant trouvé, pas besoin de créer un nouveau");
                return true;
            }

            setState(prev => ({ ...prev, isLoading: true, error: null }));
            console.log("[Push Debug] Début de la demande d'abonnement");

            // Vérifier le support
            if (!checkSupport()) {
                console.error("[Push Debug] Notifications non supportées par le navigateur");
                setState(prev => ({ ...prev, isLoading: false, error: 'Les notifications push ne sont pas supportées' }));
                return false;
            }

            // Demander la permission si nécessaire
            let permission = Notification.permission;
            console.log("[Push Debug] Permission actuelle:", permission);

            if (permission === 'default') {
                console.log("[Push Debug] Demande de permission...");
                permission = await requestPermission();
                console.log("[Push Debug] Nouvelle permission:", permission);
            }

            if (permission !== 'granted') {
                console.error("[Push Debug] Permission refusée:", permission);
                setState(prev => ({
                    ...prev,
                    isLoading: false,
                    permission,
                    error: 'Permission refusée pour les notifications'
                }));
                return false;
            }

            // Récupérer la clé publique VAPID
            const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
            console.log("[Push Debug] Clé VAPID récupérée:", vapidPublicKey ? "✅ Oui" : "❌ Non");
            if (!vapidPublicKey) {
                console.error("[Push Debug] Clé VAPID publique non configurée");
                setState(prev => ({ ...prev, isLoading: false, error: 'Clé VAPID publique non configurée' }));
                return false;
            }

            try {
                // S'abonner avec le service worker
                console.log("[Push Debug] 🔄 Attente du service worker...");

                // Vérifier d'abord si le service worker est enregistré
                let registration: ServiceWorkerRegistration;

                try {
                    console.log("[Push Debug] Vérification du Service Worker existant...");
                    const registrations = await navigator.serviceWorker.getRegistrations();
                    console.log("[Push Debug] Nombre de service workers enregistrés:", registrations.length);

                    if (registrations.length > 0) {
                        // Utiliser le premier service worker enregistré
                        registration = registrations[0];
                        console.log("[Push Debug] ✅ Service Worker existant trouvé");
                    } else {
                        // Enregistrer un nouveau service worker
                        console.log("[Push Debug] 🔄 Aucun Service Worker trouvé, enregistrement en cours...");
                        registration = await navigator.serviceWorker.register('/sw.js');
                        console.log("[Push Debug] ✅ Service Worker enregistré avec succès");

                        // Attendre que le service worker soit activé
                        if (registration.installing) {
                            console.log("[Push Debug] 🔄 Attente de l'activation du Service Worker...");
                            await new Promise<void>((resolve) => {
                                const worker = registration.installing;
                                if (!worker) {
                                    resolve();
                                    return;
                                }

                                worker.addEventListener('statechange', function () {
                                    console.log("[Push Debug] État du Service Worker:", this.state);
                                    if (this.state === 'activated') {
                                        resolve();
                                    }
                                });
                            });
                            console.log("[Push Debug] ✅ Service Worker activé");
                        }
                    }

                    // Attendre que le service worker soit prêt
                    await navigator.serviceWorker.ready;
                    console.log("[Push Debug] ✅ Service Worker prêt à l'utilisation");

                } catch (err: any) {
                    console.error("[Push Debug] ❌ Erreur lors de la gestion du Service Worker:", err);
                    throw new Error(`Problème avec le Service Worker: ${err.message}`);
                }

                console.log("[Push Debug] ✅ Service Worker prêt, création de l'abonnement...");

                // Convertir la clé VAPID en Uint8Array
                const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey) as Uint8Array;
                console.log("[Push Debug] 🔑 Clé VAPID convertie, longueur:", applicationServerKey.length);

                try {
                    // Création de l'abonnement avec une gestion explicite des erreurs
                    const subscription = await registration.pushManager.subscribe({
                        userVisibleOnly: true,
                        applicationServerKey: applicationServerKey,
                    });

                    console.log("[Push Debug] ✅ Abonnement push créé côté client:",
                        subscription ? "OK" : "ERREUR");

                    if (!subscription) {
                        throw new Error("L'abonnement n'a pas pu être créé");
                    }

                    console.log("[Push Debug] 📑 Détails de l'abonnement:", {
                        endpoint: subscription.endpoint.substring(0, 30) + "...",
                        expirationTime: subscription.expirationTime || "non défini"
                    });

                    // Vérifier l'ID utilisateur
                    const userId = localStorage.getItem('userId') || '';
                    console.log("[Push Debug] 📤 Envoi au serveur avec userId:", userId);

                    // Sauvegarder l'abonnement sur le serveur
                    try {
                        const response = await fetch('/api/notifications/subscribe', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                // On ajoute l'ID utilisateur de la session pour l'authentifier
                                'x-user-id': userId
                            },
                            body: JSON.stringify({
                                subscription: subscription.toJSON(),
                            }),
                        });

                        console.log("[Push Debug] 📡 Réponse serveur reçue, status:", response.status);

                        if (!response.ok) {
                            const errorText = await response.text();
                            console.error("[Push Debug] Erreur réponse serveur:", errorText);
                            throw new Error(`Erreur serveur: ${response.status} - ${errorText || response.statusText}`);
                        }

                        const data = await response.json();
                        console.log("[Push Debug] ✅ Données serveur:", data);

                        // Mettre à jour l'état
                        setState(prev => ({
                            ...prev,
                            isSubscribed: true,
                            subscription,
                            isLoading: false,
                            error: null,
                        }));

                        // Stocker l'état des notifications
                        if (typeof window !== 'undefined') {
                            localStorage.setItem('notification-status', 'granted');
                        }

                        console.log('[Push Debug] ✅ Abonnement aux notifications push réussi');
                        return true;
                    } catch (serverError: any) {
                        console.error("[Push Debug] ❌ Erreur lors de la communication avec le serveur:", serverError);
                        setState(prev => ({
                            ...prev,
                            isLoading: false,
                            error: `Erreur de communication avec le serveur: ${serverError.message}`
                        }));
                        return false;
                    }
                } catch (subscriptionError: any) {
                    console.error("[Push Debug] ❌ Erreur lors de la création de l'abonnement:", subscriptionError);
                    setState(prev => ({
                        ...prev,
                        isLoading: false,
                        error: `Erreur lors de la création de l'abonnement: ${subscriptionError.message}`
                    }));
                    return false;
                }
            } catch (subscribeError: any) {
                console.error('[Push Debug] Erreur pendant le processus d\'abonnement:', subscribeError);
                setState(prev => ({
                    ...prev,
                    isLoading: false,
                    error: subscribeError.message || 'Erreur lors de l\'abonnement',
                }));
                return false;
            }

        } catch (error: any) {
            console.error('[Push Debug] Erreur générale lors de l\'abonnement aux notifications:', error);
            setState(prev => ({
                ...prev,
                isLoading: false,
                error: error.message || 'Erreur lors de l\'abonnement',
            }));
            return false;
        }
    }, [checkSupport, requestPermission, getExistingSubscription, state.isLoading]);

    /**
     * Se désabonne des notifications push
     */
    const unsubscribe = useCallback(async (): Promise<boolean> => {
        try {
            setState(prev => ({ ...prev, isLoading: true, error: null }));

            const subscription = await getExistingSubscription();
            if (!subscription) {
                setState(prev => ({
                    ...prev,
                    isLoading: false,
                    isSubscribed: false,
                }));
                return true;
            }

            // Désabonner côté client
            await subscription.unsubscribe();

            // Notifier le serveur
            await fetch('/api/notifications/unsubscribe', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    endpoint: subscription.endpoint,
                }),
            });

            setState(prev => ({
                ...prev,
                isSubscribed: false,
                subscription: null,
                isLoading: false,
                error: null,
            }));

            // Mettre à jour le statut dans le stockage
            if (typeof window !== 'undefined') {
                localStorage.setItem('notification-status', 'denied');
            }

            console.log('✅ Désabonnement des notifications push réussi');
            return true;

        } catch (error: any) {
            console.error('Erreur lors du désabonnement:', error);
            setState(prev => ({
                ...prev,
                isLoading: false,
                error: error.message || 'Erreur lors du désabonnement',
            }));
            return false;
        }
    }, [getExistingSubscription]);

    /**
     * Teste l'envoi d'une notification
     */
    const testNotification = useCallback(async (): Promise<boolean> => {
        try {
            // Récupérer l'ID utilisateur
            const userId = localStorage.getItem('userId');
            if (!userId) {
                throw new Error('Utilisateur non connecté');
            }

            const response = await fetch('/api/notifications/test', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-id': userId
                },
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || 'Erreur lors du test de notification');
            }

            console.log('✅ Test de notification envoyé');
            return true;

        } catch (error: any) {
            console.error('Erreur lors du test de notification:', error);
            setState(prev => ({
                ...prev,
                error: error.message || 'Erreur lors du test',
            }));
            return false;
        }
    }, []);

    // Initialisation - utiliser un effet pour marquer comme initialisé
    useEffect(() => {
        if (typeof window !== 'undefined' && !isInitialized) {
            console.log("[Push Debug] 🔄 Initialisation du hook usePushNotifications");
            checkSupport();
            getExistingSubscription().then(() => {
                setIsInitialized(true);
                console.log("[Push Debug] ✅ Hook usePushNotifications initialisé");
            });

            // Listener pour réinitialiser le flag d'auto-abonnement
            const handleResetAutoSubscription = () => {
                console.log("[Push Debug] 🔄 Reset du flag d'auto-abonnement reçu");
                setAutoSubscriptionAttempted(false);
            };

            window.addEventListener('reset-auto-subscription', handleResetAutoSubscription);

            return () => {
                window.removeEventListener('reset-auto-subscription', handleResetAutoSubscription);
            };
        }
    }, [checkSupport, getExistingSubscription, isInitialized]);

    // Auto-abonnement si permission accordée mais pas encore abonné
    useEffect(() => {
        // Ne pas exécuter avant l'initialisation complète
        if (!isInitialized) {
            return;
        }

        const autoSubscribeIfPermissionGranted = async () => {
            // Éviter les appels multiples
            if (autoSubscriptionAttempted) {
                console.log("[Push Debug] ⏸️ Auto-abonnement déjà tenté, ignoré");
                return;
            }

            // Éviter si déjà en cours de chargement
            if (state.isLoading) {
                console.log("[Push Debug] ⏸️ Auto-abonnement ignoré - chargement en cours");
                return;
            }

            // Attendre un peu que les autres états se stabilisent
            setTimeout(async () => {
                // Vérification plus stricte de l'état
                if (
                    state.isSupported &&
                    state.permission === 'granted' &&
                    !state.isSubscribed &&  // Important: pas déjà abonné
                    !state.isLoading &&
                    !state.subscription &&  // Pas d'abonnement existant
                    !autoSubscriptionAttempted
                ) {
                    console.log("[Push Debug] 🔄 Permission accordée mais pas abonné, abonnement automatique...");

                    // Marquer comme tenté pour éviter les répétitions
                    setAutoSubscriptionAttempted(true);

                    // Vérifier la permission réelle du navigateur (priorité sur localStorage)
                    const realPermission = typeof window !== 'undefined' && 'Notification' in window
                        ? Notification.permission
                        : 'default';

                    const notificationStatus = typeof window !== 'undefined'
                        ? localStorage.getItem('notification-status')
                        : null;

                    console.log("[Push Debug] 📋 Vérification des permissions:", {
                        realPermission,
                        statePermission: state.permission,
                        localStorageStatus: notificationStatus,
                        isSubscribed: state.isSubscribed,
                        hasSubscription: !!state.subscription
                    });

                    // Abonnement automatique si la permission du navigateur est accordée
                    // ET que l'utilisateur n'est vraiment pas abonné
                    if (realPermission === 'granted' && !state.isSubscribed && !state.subscription) {
                        console.log("[Push Debug] 🚀 Lancement de l'abonnement automatique (permission navigateur = granted)");

                        // Mettre à jour le localStorage pour refléter la réalité
                        if (typeof window !== 'undefined') {
                            localStorage.setItem('notification-status', 'granted');
                        }

                        try {
                            const result = await subscribe();
                            console.log("[Push Debug] ✅ Résultat de l'auto-abonnement:", result ? "Succès" : "Échec");

                            // Si échec, permettre une nouvelle tentative plus tard
                            if (!result) {
                                setAutoSubscriptionAttempted(false);
                            }
                        } catch (err) {
                            console.error("[Push Debug] ❌ Erreur lors de l'auto-abonnement:", err);
                            // Permettre une nouvelle tentative plus tard
                            setAutoSubscriptionAttempted(false);
                        }
                    } else {
                        console.log("[Push Debug] ⏸️ Auto-abonnement ignoré - raisons:", {
                            permissionOK: realPermission === 'granted',
                            notSubscribed: !state.isSubscribed,
                            noSubscription: !state.subscription
                        });
                    }
                } else {
                    console.log("[Push Debug] ⏸️ Auto-abonnement ignoré - conditions non remplies:", {
                        isSupported: state.isSupported,
                        permission: state.permission,
                        isSubscribed: state.isSubscribed,
                        isLoading: state.isLoading,
                        hasSubscription: !!state.subscription,
                        alreadyAttempted: autoSubscriptionAttempted,
                        isInitialized
                    });
                }
            }, 2000); // Délai de 2 secondes pour éviter les conflits
        };

        autoSubscribeIfPermissionGranted();
    }, [isInitialized, state.isSupported, state.permission, state.isSubscribed, state.isLoading, state.subscription, autoSubscriptionAttempted, subscribe]);

    return {
        ...state,
        subscribe,
        unsubscribe,
        requestPermission,
        testNotification,
        refresh: getExistingSubscription,
    };
}

/**
 * Convertit une clé VAPID base64 en Uint8Array
 */
function urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
        .replace(/\-/g, '+')
        .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

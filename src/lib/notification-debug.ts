/**
 * Utilitaires de débogage pour les notifications push
 * À utiliser temporairement pour tester et déboguer le système
 */

export const NotificationDebugUtils = {
    /**
     * Force l'enregistrement du service worker
     */
    async forceRegisterServiceWorker() {
        console.log("🔧 [Debug] Forçage de l'enregistrement du Service Worker");

        if (!('serviceWorker' in navigator)) {
            console.error("❌ [Debug] Service Worker non supporté");
            return false;
        }

        try {
            // Désinscrire tous les service workers existants
            const registrations = await navigator.serviceWorker.getRegistrations();
            for (const registration of registrations) {
                await registration.unregister();
                console.log("🗑️ [Debug] Service Worker désenregistré:", registration.scope);
            }

            // Réenregistrer le service worker
            const registration = await navigator.serviceWorker.register('/sw.js');
            console.log("✅ [Debug] Service Worker réenregistré:", registration.scope);

            // Attendre qu'il soit actif
            if (registration.installing) {
                await new Promise<void>((resolve) => {
                    registration.installing!.addEventListener('statechange', function () {
                        if (this.state === 'activated') {
                            console.log("✅ [Debug] Service Worker activé");
                            resolve();
                        }
                    });
                });
            }

            // Vérifier qu'il est prêt
            await navigator.serviceWorker.ready;
            console.log("✅ [Debug] Service Worker prêt à l'utilisation");

            return true;

        } catch (error) {
            console.error("❌ [Debug] Erreur lors de l'enregistrement forcé:", error);
            return false;
        }
    },

    /**
     * Vérifie l'état du service worker
     */
    async checkServiceWorkerStatus() {
        console.log("🔍 [Debug] Vérification de l'état du Service Worker");

        if (!('serviceWorker' in navigator)) {
            console.error("❌ [Debug] Service Worker non supporté");
            return false;
        }

        try {
            // Vérifier l'enregistrement
            const registrations = await navigator.serviceWorker.getRegistrations();
            console.log("📋 [Debug] Service Workers enregistrés:", registrations.length);

            registrations.forEach((reg, index) => {
                console.log(`📋 [Debug] SW ${index + 1}:`, {
                    scope: reg.scope,
                    state: reg.active?.state,
                    scriptURL: reg.active?.scriptURL
                });
            });

            // Vérifier si ready
            try {
                const registration = await navigator.serviceWorker.ready;
                console.log("✅ [Debug] Service Worker prêt:", {
                    scope: registration.scope,
                    state: registration.active?.state
                });
                return true;
            } catch (error) {
                console.error("❌ [Debug] Service Worker pas prêt:", error);
                return false;
            }

        } catch (error) {
            console.error("❌ [Debug] Erreur lors de la vérification du Service Worker:", error);
            return false;
        }
    },

    /**
     * Réinitialise le flag d'auto-abonnement pour permettre un nouveau test
     */
    resetAutoSubscriptionFlag() {
        console.log("🔄 [Debug] Réinitialisation du flag d'auto-abonnement");

        // Déclencher un événement personnalisé pour réinitialiser le flag
        window.dispatchEvent(new CustomEvent('reset-auto-subscription'));

        // Forcer le rafraîchissement de l'état
        setTimeout(() => {
            window.location.reload();
        }, 500);
    },

    /**
     * Force la synchronisation entre la permission du navigateur et localStorage
     */
    syncPermissionWithStorage() {
        console.log("🔄 [Debug] Synchronisation permission navigateur <-> localStorage");

        if (!('Notification' in window)) {
            console.error("❌ [Debug] Notifications non supportées");
            return;
        }

        const realPermission = Notification.permission;
        const storedStatus = localStorage.getItem('notification-status');
        const sessionDismissed = sessionStorage.getItem('notification-prompt-dismissed');

        console.log("📊 [Debug] État avant synchronisation:", {
            realPermission,
            storedStatus,
            sessionDismissed
        });

        // Synchroniser selon la permission réelle
        if (realPermission === 'granted') {
            localStorage.setItem('notification-status', 'granted');
            sessionStorage.removeItem('notification-prompt-dismissed');
            console.log("✅ [Debug] Synchronisé vers 'granted'");
        } else if (realPermission === 'denied') {
            localStorage.setItem('notification-status', 'denied');
            sessionStorage.removeItem('notification-prompt-dismissed');
            console.log("❌ [Debug] Synchronisé vers 'denied'");
        } else if (realPermission === 'default') {
            localStorage.removeItem('notification-status');
            sessionStorage.removeItem('notification-prompt-dismissed');
            console.log("🔄 [Debug] Synchronisé vers 'default' (nettoyé)");
        }

        // Recharger la page pour appliquer
        setTimeout(() => {
            window.location.reload();
        }, 1000);
    },

    /**
     * Force l'affichage du prompt de notification
     */
    forceShowPrompt() {
        console.log("🔧 [Debug] Forçage de l'affichage du prompt");

        // Supprimer les flags qui empêchent l'affichage
        localStorage.removeItem('notification-status');
        sessionStorage.removeItem('notification-prompt-dismissed');

        // Déclencher l'événement
        window.dispatchEvent(new Event('show-notification-prompt'));

        // Recharger la page pour appliquer les changements
        setTimeout(() => {
            window.location.reload();
        }, 500);
    },

    /**
     * Force la réinitialisation complète des notifications
     */
    async resetNotifications() {
        console.log("🔧 [Debug] Réinitialisation complète des notifications");

        try {
            // Supprimer l'abonnement existant
            const registration = await navigator.serviceWorker.ready;
            const subscription = await registration.pushManager.getSubscription();
            if (subscription) {
                await subscription.unsubscribe();
                console.log("🗑️ [Debug] Abonnement supprimé côté client");
            }

            // Nettoyer le stockage local
            localStorage.removeItem('notification-status');
            sessionStorage.removeItem('notification-prompt-dismissed');

            console.log("✅ [Debug] Réinitialisation terminée");

            // Recharger la page
            setTimeout(() => {
                window.location.reload();
            }, 1000);

        } catch (error) {
            console.error("❌ [Debug] Erreur lors de la réinitialisation:", error);
        }
    },

    /**
     * Affiche l'état actuel des notifications
     */
    async showCurrentState() {
        console.log("📊 [Debug] État actuel des notifications:");

        const state = {
            permission: Notification?.permission || 'non-disponible',
            localStorage: localStorage.getItem('notification-status'),
            sessionStorage: sessionStorage.getItem('notification-prompt-dismissed'),
            serviceWorker: 'serviceWorker' in navigator,
            pushManager: 'PushManager' in window,
            hasSubscription: false,
            subscription: null as any
        };

        try {
            if (state.serviceWorker) {
                const registration = await navigator.serviceWorker.ready;
                const subscription = await registration.pushManager.getSubscription();
                state.hasSubscription = !!subscription;
                state.subscription = subscription ? {
                    endpoint: subscription.endpoint.substring(0, 50) + '...',
                    expirationTime: subscription.expirationTime
                } : null;
            }
        } catch (error) {
            console.error("Erreur lors de la vérification de l'abonnement:", error);
        }

        console.table(state);
        return state;
    },

    /**
     * Force l'abonnement push pour l'utilisateur fahardine (bypass des vérifications)
     */
    async forceSubscribeForFahardine() {
        console.log("🚀 [Debug] Forçage de l'abonnement push pour fahardine");

        try {
            // Définir explicitement l'utilisateur comme fahardine
            localStorage.setItem('userId', 'fahardine');
            console.log("👤 [Debug] UserID défini sur: fahardine");

            // Demander la permission si nécessaire
            if (Notification.permission === 'default') {
                const permission = await Notification.requestPermission();
                console.log("📝 [Debug] Permission obtenue:", permission);

                if (permission !== 'granted') {
                    throw new Error('Permission refusée');
                }
            }

            // Obtenir la clé VAPID
            const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
            if (!vapidKey) {
                throw new Error('Clé VAPID non configurée');
            }

            // S'abonner
            console.log("🔄 [Debug] Création de l'abonnement push...");
            const registration = await navigator.serviceWorker.ready;
            const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: this.urlBase64ToUint8Array(vapidKey)
            });

            console.log("📱 [Debug] Abonnement créé:", subscription.endpoint.substring(0, 50) + '...');

            // Envoyer au serveur avec l'ID fahardine
            console.log("📤 [Debug] Envoi au serveur...");
            const response = await fetch('/api/notifications/subscribe', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-id': 'fahardine'
                },
                body: JSON.stringify({
                    subscription: subscription.toJSON()
                })
            });

            console.log("📡 [Debug] Réponse serveur:", response.status, response.statusText);

            if (response.ok) {
                const result = await response.json();
                console.log("✅ [Debug] Abonnement enregistré:", result);
                localStorage.setItem('notification-status', 'granted');
            } else {
                const error = await response.text();
                console.error("❌ [Debug] Erreur serveur:", error);
                throw new Error(`Erreur serveur: ${error}`);
            }

        } catch (error) {
            console.error("❌ [Debug] Erreur lors de l'abonnement forcé pour fahardine:", error);
            throw error;
        }
    },

    /**
     * Force l'abonnement push (bypass des vérifications)
     */
    async forceSubscribe() {
        console.log("🚀 [Debug] Forçage de l'abonnement push");

        try {
            // Demander la permission si nécessaire
            if (Notification.permission === 'default') {
                const permission = await Notification.requestPermission();
                console.log("📝 [Debug] Permission obtenue:", permission);

                if (permission !== 'granted') {
                    throw new Error('Permission refusée');
                }
            }

            // Obtenir la clé VAPID
            const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
            if (!vapidKey) {
                throw new Error('Clé VAPID non configurée');
            }

            // S'abonner
            const registration = await navigator.serviceWorker.ready;
            const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: this.urlBase64ToUint8Array(vapidKey)
            });

            console.log("📱 [Debug] Abonnement créé:", subscription.endpoint.substring(0, 50) + '...');

            // Envoyer au serveur
            const response = await fetch('/api/notifications/subscribe', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-id': localStorage.getItem('userId') || ''
                },
                body: JSON.stringify({
                    subscription: subscription.toJSON()
                })
            });

            if (response.ok) {
                console.log("✅ [Debug] Abonnement enregistré sur le serveur");
                localStorage.setItem('notification-status', 'granted');
            } else {
                const error = await response.text();
                console.error("❌ [Debug] Erreur serveur:", error);
            }

        } catch (error) {
            console.error("❌ [Debug] Erreur lors de l'abonnement forcé:", error);
        }
    },

    /**
     * Teste l'envoi d'une notification à un utilisateur spécifique
     */
    async testNotificationForUser(userId: string, customMessage?: string, customTitle?: string) {
        console.log(`🧪 [Debug] Test de notification pour l'utilisateur: ${userId}`);

        try {
            const response = await fetch('/api/notifications/test', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    userId,
                    message: customMessage,
                    title: customTitle
                })
            });

            const result = await response.json();

            if (response.ok) {
                console.log("✅ [Debug] Notification envoyée avec succès:", result);
                return true;
            } else {
                console.error("❌ [Debug] Erreur envoi notification:", result);
                return false;
            }

        } catch (error) {
            console.error("❌ [Debug] Erreur lors du test de notification:", error);
            return false;
        }
    },

    /**
     * Teste l'envoi d'une notification à fahardine
     */
    async testNotificationForFahardine() {
        console.log("🧪 [Debug] Test de notification spécifique pour fahardine");

        return this.testNotificationForUser(
            'fahardine',
            'Test spécial pour fahardine ! Si tu vois ce message, l\'abonnement fonctionne parfaitement.',
            '🎯 Test Fahardine'
        );
    },

    /**
     * Convertit une clé VAPID base64 en Uint8Array
     */
    urlBase64ToUint8Array(base64String: string): Uint8Array {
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
};

// Exposer les utilitaires dans la console pour le débogage
if (typeof window !== 'undefined') {
    (window as any).NotificationDebug = NotificationDebugUtils;
    console.log("🔧 Utilitaires de débogage disponibles dans window.NotificationDebug");
}

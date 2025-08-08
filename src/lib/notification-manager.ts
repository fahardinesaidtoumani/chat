'use client';

/**
 * Gestionnaire centralisé des notifications push
 * Évite les instances multiples et les appels redondants
 */

let notificationManagerInstance: NotificationManager | null = null;

interface NotificationState {
    isSupported: boolean;
    permission: NotificationPermission;
    isSubscribed: boolean;
    isLoading: boolean;
    error: string | null;
    subscription: PushSubscription | null;
    isInitialized: boolean;
}

class NotificationManager {
    private state: NotificationState = {
        isSupported: false,
        permission: 'default',
        isSubscribed: false,
        isLoading: false,
        error: null,
        subscription: null,
        isInitialized: false,
    };

    private listeners: Array<(state: NotificationState) => void> = [];
    private autoSubscriptionAttempted = false;

    constructor() {
        if (typeof window !== 'undefined') {
            this.init();
        }
    }

    private async init() {
        console.log("[NotificationManager] 🔄 Initialisation du gestionnaire centralisé");

        this.checkSupport();
        await this.getExistingSubscription();

        this.state.isInitialized = true;
        this.notifyListeners();

        console.log("[NotificationManager] ✅ Gestionnaire initialisé");
    }

    private notifyListeners() {
        this.listeners.forEach(listener => listener(this.state));
    }

    public subscribe(listener: (state: NotificationState) => void) {
        this.listeners.push(listener);

        // Envoyer l'état actuel immédiatement
        listener(this.state);

        return () => {
            const index = this.listeners.indexOf(listener);
            if (index > -1) {
                this.listeners.splice(index, 1);
            }
        };
    }

    private checkSupport(): boolean {
        const serviceWorkerSupport = 'serviceWorker' in navigator;
        const pushManagerSupport = 'PushManager' in window;
        const notificationSupport = 'Notification' in window;
        const isSupported = serviceWorkerSupport && pushManagerSupport && notificationSupport;

        if (!this.state.isInitialized) {
            console.log("[NotificationManager] Support des notifications:", {
                serviceWorker: serviceWorkerSupport,
                pushManager: pushManagerSupport,
                notification: notificationSupport,
                isSupported
            });
        }

        let currentPermission = 'default' as NotificationPermission;
        if (isSupported && notificationSupport) {
            currentPermission = Notification.permission;
        }

        this.state.isSupported = isSupported;
        this.state.permission = currentPermission;

        return isSupported;
    }

    private async getExistingSubscription(): Promise<PushSubscription | null> {
        console.log("[NotificationManager] 🔍 getExistingSubscription() DÉBUT");
        try {
            if (!this.checkSupport()) {
                console.log("[NotificationManager] ❌ Support non disponible dans getExistingSubscription");
                return null;
            }

            console.log("[NotificationManager] ⏳ Attente de navigator.serviceWorker.ready...");

            // Ajouter un timeout pour éviter l'attente infinie
            const serviceWorkerPromise = navigator.serviceWorker.ready;
            const timeoutPromise = new Promise<never>((_, reject) => {
                setTimeout(() => reject(new Error('ServiceWorker timeout après 10 secondes')), 10000);
            });

            const registration = await Promise.race([serviceWorkerPromise, timeoutPromise]);
            console.log("[NotificationManager] ✅ ServiceWorker ready obtenu:", !!registration);

            console.log("[NotificationManager] 🔍 Recherche d'abonnement existant...");
            const subscription = await registration.pushManager.getSubscription();
            console.log("[NotificationManager] 📊 Abonnement trouvé:", !!subscription);

            this.state.subscription = subscription;
            this.state.isSubscribed = !!subscription;

            if (!this.state.isInitialized && subscription) {
                console.log("[NotificationManager] Abonnement existant trouvé");
            }

            this.notifyListeners();
            return subscription;
        } catch (error) {
            console.error('[NotificationManager] ❌ Erreur lors de la récupération de l\'abonnement:', error);

            // Si c'est un timeout ServiceWorker, essayer de l'enregistrer
            if (error instanceof Error && error.message.includes('ServiceWorker timeout')) {
                console.log('[NotificationManager] 🔧 Tentative d\'enregistrement du ServiceWorker...');
                try {
                    await navigator.serviceWorker.register('/sw.js');
                    console.log('[NotificationManager] ✅ ServiceWorker enregistré avec succès');

                    // Réessayer après enregistrement
                    const registration = await navigator.serviceWorker.ready;
                    const subscription = await registration.pushManager.getSubscription();

                    this.state.subscription = subscription;
                    this.state.isSubscribed = !!subscription;
                    this.notifyListeners();
                    return subscription;
                } catch (retryError) {
                    console.error('[NotificationManager] ❌ Échec de l\'enregistrement du ServiceWorker:', retryError);
                }
            }

            this.state.error = 'Impossible de récupérer l\'abonnement existant';
            this.notifyListeners();
            return null;
        }
    }

    public async requestSubscription(): Promise<boolean> {
        console.log("[NotificationManager] 🎯 requestSubscription() DÉBUT - état actuel:", {
            isLoading: this.state.isLoading,
            isSubscribed: this.state.isSubscribed,
            permission: this.state.permission,
            isSupported: this.state.isSupported
        });

        if (this.state.isLoading) {
            console.log("[NotificationManager] ⏸️ Abonnement déjà en cours");
            return false;
        }

        // Vérifier d'abord s'il existe déjà un abonnement
        const existingSubscription = await this.getExistingSubscription();
        if (existingSubscription) {
            console.log("[NotificationManager] ⏸️ Abonnement existant trouvé");
            return true;
        }

        this.state.isLoading = true;
        this.state.error = null;
        this.notifyListeners();

        try {
            console.log("[NotificationManager] 🚀 Début de la demande d'abonnement");

            if (!this.checkSupport()) {
                throw new Error('Les notifications push ne sont pas supportées');
            }

            // Demander la permission si nécessaire
            let permission = Notification.permission;
            console.log("[NotificationManager] 📍 Permission actuelle:", permission);

            if (permission === 'default') {
                console.log("[NotificationManager] 🔔 Demande explicite de permission au navigateur");
                try {
                    // Forcer l'affichage du dialogue natif du navigateur
                    permission = await new Promise<NotificationPermission>((resolve) => {
                        Notification.requestPermission().then(result => {
                            console.log("[NotificationManager] 📣 Résultat de la demande de permission:", result);
                            resolve(result);
                        }).catch(error => {
                            console.error("[NotificationManager] ❌ Erreur lors de la demande de permission:", error);
                            resolve('denied');
                        });
                    });

                    // Mettre à jour immédiatement l'état local
                    this.state.permission = permission;
                    this.notifyListeners();

                } catch (error) {
                    console.error("[NotificationManager] ❌ Exception lors de la demande de permission:", error);
                    permission = 'denied';
                }
            }

            if (permission !== 'granted') {
                throw new Error('Permission refusée pour les notifications');
            }

            this.state.permission = permission;
            console.log("[NotificationManager] ✅ Permission accordée, préparation du Service Worker");

            // Récupérer la clé VAPID
            const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
            console.log("[NotificationManager] 🔑 Clé VAPID:", vapidPublicKey ? "Présente" : "Manquante");

            if (!vapidPublicKey) {
                throw new Error('Clé VAPID publique non configurée');
            }

            // Attendre le Service Worker avec gestion spéciale pour le mode dev
            console.log("[NotificationManager] ⏳ Attente du Service Worker...");

            let registration;
            try {
                // En mode développement, essayer de forcer l'enregistrement d'abord
                if (process.env.NODE_ENV === 'development') {
                    console.log("[NotificationManager] 🔧 Mode développement détecté - Forçage SW");
                    registration = await navigator.serviceWorker.register('/sw.js', {
                        scope: '/',
                        updateViaCache: 'none'
                    });
                    console.log("[NotificationManager] ✅ SW forcé en mode dev");
                }

                // Attendre qu'il soit prêt avec timeout
                const readyPromise = navigator.serviceWorker.ready;
                const timeoutPromise = new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Service Worker timeout après 15 secondes')), 15000)
                );

                registration = await Promise.race([readyPromise, timeoutPromise]) as ServiceWorkerRegistration;
                console.log("[NotificationManager] ✅ Service Worker prêt:", registration);

            } catch (swError: any) {
                console.error("[NotificationManager] ❌ Erreur Service Worker:", swError);
                throw new Error(`Service Worker non disponible: ${swError.message}`);
            }

            // Créer l'abonnement
            console.log("[NotificationManager] 📡 Création de l'abonnement push...");
            const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: this.urlBase64ToUint8Array(vapidPublicKey),
            });
            console.log("[NotificationManager] ✅ Abonnement créé côté client");

            // Sauvegarder sur le serveur
            const userId = localStorage.getItem('userId') || '';
            console.log("[NotificationManager] 🔍 userId récupéré:", userId);
            console.log("[NotificationManager] 🔍 localStorage userId:", localStorage.getItem('userId'));
            console.log("[NotificationManager] 🔍 sessionStorage userId:", sessionStorage.getItem('userId'));

            if (!userId) {
                console.error("[NotificationManager] ❌ Aucun userId trouvé dans localStorage");
                throw new Error('Utilisateur non authentifié. Veuillez vous connecter pour activer les notifications.');
            }

            console.log("[NotificationManager] 📤 Envoi vers le serveur...");
            const response = await fetch('/api/notifications/subscribe', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-id': userId
                },
                body: JSON.stringify({
                    subscription: subscription.toJSON(),
                }),
            });

            console.log("[NotificationManager] 📡 Réponse du serveur:", response.status, response.statusText);

            if (!response.ok) {
                const errorText = await response.text();
                console.error("[NotificationManager] ❌ Erreur serveur:", errorText);
                throw new Error(`Erreur lors de la sauvegarde de l'abonnement: ${response.status} ${errorText}`);
            }

            const result = await response.json();
            console.log("[NotificationManager] ✅ Réponse JSON du serveur:", result);

            this.state.isSubscribed = true;
            this.state.subscription = subscription;
            this.state.isLoading = false;
            this.state.error = null;

            localStorage.setItem('notification-status', 'granted');

            console.log('[NotificationManager] ✅ Abonnement réussi complètement');
            this.notifyListeners();
            return true;

        } catch (error: any) {
            console.error('[NotificationManager] ❌ Erreur lors de l\'abonnement:', error);
            this.state.isLoading = false;
            this.state.error = error.message;
            this.notifyListeners();
            return false;
        }
    }

    public async autoSubscribeIfPermissionGranted(): Promise<void> {
        if (!this.state.isInitialized || this.autoSubscriptionAttempted) {
            return;
        }

        // Si la permission est déjà accordée, on s'abonne automatiquement
        if (
            this.state.isSupported &&
            this.state.permission === 'granted' &&
            !this.state.isSubscribed &&
            !this.state.isLoading &&
            !this.state.subscription
        ) {
            console.log("[NotificationManager] 🔄 Auto-abonnement déclenché immédiatement après autorisation");
            this.autoSubscriptionAttempted = true;

            try {
                const result = await this.requestSubscription();
                console.log("[NotificationManager] ✅ Résultat de l'auto-abonnement:", result ? "Succès" : "Échec");

                // En cas d'échec, permettre une nouvelle tentative plus tard
                if (!result) {
                    this.autoSubscriptionAttempted = false;
                }
            } catch (err) {
                console.error("[NotificationManager] ❌ Erreur lors de l'auto-abonnement:", err);
                // Permettre une nouvelle tentative plus tard
                this.autoSubscriptionAttempted = false;
            }
        }
    }

    private urlBase64ToUint8Array(base64String: string): Uint8Array {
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

    public getState(): NotificationState {
        return { ...this.state };
    }
}

export function getNotificationManager(): NotificationManager {
    if (typeof window === 'undefined') {
        // Retourner un objet mock côté serveur
        return {
            subscribe: () => () => { },
            requestSubscription: async () => false,
            autoSubscribeIfPermissionGranted: async () => { },
            getState: () => ({
                isSupported: false,
                permission: 'default' as NotificationPermission,
                isSubscribed: false,
                isLoading: false,
                error: null,
                subscription: null,
                isInitialized: false,
            }),
        } as any;
    }

    if (!notificationManagerInstance) {
        notificationManagerInstance = new NotificationManager();
    }

    return notificationManagerInstance;
}

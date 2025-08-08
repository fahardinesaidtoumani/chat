'use client';

import { useState } from 'react';

/**
 * Composant de debug pour tester les notifications
 * À placer temporairement dans une page pour diagnostiquer les problèmes
 */
export default function NotificationDebugger() {
    const [logs, setLogs] = useState<string[]>([]);

    const addLog = (message: string) => {
        const timestamp = new Date().toLocaleTimeString();
        const logMessage = `[${timestamp}] ${message}`;
        console.log(logMessage);
        setLogs(prev => [...prev, logMessage]);
    };

    const testDirectPermission = async () => {
        setLogs([]);
        addLog("🚀 Test de demande directe de permission");

        try {
            // Vérifier le support
            if (!('Notification' in window)) {
                addLog("❌ Notifications non supportées");
                return;
            }

            addLog(`📍 Permission actuelle: ${Notification.permission}`);

            if (Notification.permission === 'default') {
                addLog("🔔 Demande de permission...");
                const permission = await Notification.requestPermission();
                addLog(`📣 Résultat: ${permission}`);
            } else {
                addLog(`✅ Permission déjà accordée: ${Notification.permission}`);
            }

        } catch (error: any) {
            addLog(`❌ Erreur: ${error.message}`);
        }
    };

    const testServiceWorker = async () => {
        addLog("🔧 Test du Service Worker");

        try {
            if (!('serviceWorker' in navigator)) {
                addLog("❌ Service Worker non supporté");
                return;
            }

            addLog("✅ Service Worker supporté");

            // Vérifier l'état actuel des enregistrements
            const registrations = await navigator.serviceWorker.getRegistrations();
            addLog(`📊 Enregistrements existants: ${registrations.length}`);

            if (registrations.length > 0) {
                registrations.forEach((reg, index) => {
                    addLog(`  - Registration ${index}: ${reg.scope}`);
                    addLog(`    État: ${reg.active ? 'Actif' : 'Inactif'}`);
                    addLog(`    Installing: ${reg.installing ? 'Oui' : 'Non'}`);
                    addLog(`    Waiting: ${reg.waiting ? 'Oui' : 'Non'}`);
                });
            }

            // Forcer l'enregistrement du Service Worker en mode dev
            addLog("🔄 Forçage de l'enregistrement du Service Worker...");

            try {
                const registration = await navigator.serviceWorker.register('/sw.js', {
                    scope: '/',
                    updateViaCache: 'none' // Important pour le développement
                });

                addLog("✅ Service Worker enregistré avec succès");
                addLog(`📍 Scope: ${registration.scope}`);

                // Attendre qu'il soit prêt avec un timeout
                addLog("⏳ Attente que le Service Worker soit prêt...");

                const readyPromise = navigator.serviceWorker.ready;
                const timeoutPromise = new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Timeout de 10 secondes')), 10000)
                );

                const readyRegistration = await Promise.race([readyPromise, timeoutPromise]) as ServiceWorkerRegistration;
                addLog("✅ Service Worker prêt !");

                // Vérifier PushManager
                if (!('PushManager' in window)) {
                    addLog("❌ PushManager non supporté");
                    return;
                }

                addLog("✅ PushManager supporté");

                // Vérifier abonnement existant
                const existingSubscription = await readyRegistration.pushManager.getSubscription();
                if (existingSubscription) {
                    addLog("📡 Abonnement existant trouvé");
                    addLog(`Endpoint: ${existingSubscription.endpoint.substring(0, 50)}...`);
                } else {
                    addLog("📡 Aucun abonnement existant");
                }

            } catch (regError: any) {
                addLog(`❌ Erreur d'enregistrement: ${regError.message}`);

                // En cas d'échec, essayer d'utiliser un service worker existant
                addLog("🔄 Tentative d'utilisation d'un SW existant...");
                try {
                    const existingReg = await navigator.serviceWorker.ready;
                    addLog("✅ Service Worker existant trouvé et prêt");
                } catch (existingError: any) {
                    addLog(`❌ Aucun Service Worker disponible: ${existingError.message}`);
                }
            }

        } catch (error: any) {
            addLog(`❌ Erreur Service Worker: ${error.message}`);
        }
    };

    const forceServiceWorkerReload = async () => {
        addLog("🔄 Forçage du rechargement du Service Worker");

        try {
            // Désinscrire tous les Service Workers existants
            const registrations = await navigator.serviceWorker.getRegistrations();
            addLog(`📊 ${registrations.length} enregistrement(s) trouvé(s)`);

            for (let registration of registrations) {
                addLog(`🗑️ Désinscription du SW: ${registration.scope}`);
                await registration.unregister();
            }

            // Attendre un peu puis réenregistrer
            addLog("⏳ Attente de 1 seconde...");
            await new Promise(resolve => setTimeout(resolve, 1000));

            addLog("🔄 Réenregistrement du Service Worker...");
            const newRegistration = await navigator.serviceWorker.register('/sw.js', {
                scope: '/',
                updateViaCache: 'none'
            });

            addLog("✅ Service Worker réenregistré");

            // Attendre qu'il soit prêt
            addLog("⏳ Attente que le nouveau SW soit prêt...");
            const readyReg = await navigator.serviceWorker.ready;
            addLog("✅ Nouveau Service Worker prêt !");

        } catch (error: any) {
            addLog(`❌ Erreur lors du rechargement: ${error.message}`);
        }
    };

    const testFullSubscription = async () => {
        addLog("🎯 Test complet d'abonnement");

        try {
            // 1. Permission
            await testDirectPermission();

            if (Notification.permission !== 'granted') {
                addLog("❌ Permission requise pour continuer");
                return;
            }

            // 2. Service Worker
            const registration = await navigator.serviceWorker.ready;
            addLog("✅ Service Worker prêt pour abonnement");

            // 3. Clé VAPID
            const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
            if (!vapidKey) {
                addLog("❌ Clé VAPID manquante");
                return;
            }
            addLog("🔑 Clé VAPID trouvée");

            // 4. Créer abonnement
            addLog("📡 Création de l'abonnement...");

            const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(vapidKey),
            });

            addLog("✅ Abonnement créé côté client");
            addLog(`Endpoint: ${subscription.endpoint.substring(0, 50)}...`);

            // 5. Sauvegarder sur le serveur
            addLog("💾 Sauvegarde sur le serveur...");

            // Récupérer l'ID utilisateur depuis localStorage
            const userId = localStorage.getItem('userId');
            if (!userId) {
                addLog("❌ Utilisateur non connecté - ID manquant");
                return;
            }
            addLog(`👤 Utilisateur ID: ${userId}`);

            const response = await fetch('/api/notifications/subscribe', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-id': userId
                },
                body: JSON.stringify({
                    subscription: subscription.toJSON()
                }),
            });

            if (response.ok) {
                addLog("✅ Abonnement sauvegardé sur le serveur");
            } else {
                addLog(`❌ Erreur serveur: ${response.status}`);
            }

        } catch (error: any) {
            addLog(`❌ Erreur complète: ${error.message}`);
        }
    };

    // Fonction utilitaire pour convertir la clé VAPID
    const urlBase64ToUint8Array = (base64String: string): Uint8Array => {
        const padding = '='.repeat((4 - base64String.length % 4) % 4);
        const base64 = (base64String + padding)
            .replace(/-/g, '+')
            .replace(/_/g, '/');

        const rawData = window.atob(base64);
        const outputArray = new Uint8Array(rawData.length);

        for (let i = 0; i < rawData.length; ++i) {
            outputArray[i] = rawData.charCodeAt(i);
        }
        return outputArray;
    };

    return (
        <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-lg">
            <h2 className="text-2xl font-bold mb-6">🔧 Debug Notifications</h2>

            <div className="space-y-4 mb-6">
                <button
                    onClick={testDirectPermission}
                    className="w-full px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                >
                    1. Tester la demande de permission
                </button>

                <button
                    onClick={testServiceWorker}
                    className="w-full px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
                >
                    2. Tester le Service Worker
                </button>

                <button
                    onClick={forceServiceWorkerReload}
                    className="w-full px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600"
                >
                    2.1. Forcer le rechargement du SW
                </button>

                <button
                    onClick={testFullSubscription}
                    className="w-full px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600"
                >
                    3. Test complet d'abonnement
                </button>

                <button
                    onClick={() => setLogs([])}
                    className="w-full px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
                >
                    Effacer les logs
                </button>
            </div>            <div className="bg-gray-100 p-4 rounded-lg max-h-96 overflow-y-auto">
                <h3 className="font-semibold mb-2">Logs:</h3>
                {logs.length === 0 ? (
                    <p className="text-gray-500">Aucun log pour le moment</p>
                ) : (
                    <div className="space-y-1">
                        {logs.map((log, index) => (
                            <div key={index} className="text-sm font-mono">
                                {log}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

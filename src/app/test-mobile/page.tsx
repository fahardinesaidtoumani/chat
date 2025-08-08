'use client';

import { useState, useEffect } from 'react';

export default function TestMobilePage() {
    const [logs, setLogs] = useState<string[]>([]);
    const [status, setStatus] = useState<string>('');

    const log = (message: string) => {
        const timestamp = new Date().toLocaleTimeString();
        const logEntry = `[${timestamp}] ${message}`;
        setLogs(prev => [...prev, logEntry]);
        console.log(message);
    };

    const updateStatus = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
        setStatus(message);
        log(message);
    };

    const checkAuth = () => {
        log('🔍 Vérification de l\'authentification...');

        const userId = localStorage.getItem('userId');
        const sessionUserId = sessionStorage.getItem('userId');
        const notificationStatus = localStorage.getItem('notification-status');

        log(`📱 localStorage userId: ${userId || 'null'}`);
        log(`📱 sessionStorage userId: ${sessionUserId || 'null'}`);
        log(`📱 notification-status: ${notificationStatus || 'null'}`);

        if (userId) {
            updateStatus(`✅ Utilisateur authentifié: ${userId}`, 'success');
        } else {
            updateStatus('❌ Aucun utilisateur authentifié', 'error');
        }
    };

    const setTestUser = () => {
        const testUserId = 'cmdxkqq4g0000jfas9j0m5dke';
        localStorage.setItem('userId', testUserId);
        log(`👤 Utilisateur test défini: ${testUserId}`);
        updateStatus(`✅ Utilisateur test défini: ${testUserId}`, 'success');
    };

    const clearAuth = () => {
        localStorage.removeItem('userId');
        sessionStorage.removeItem('userId');
        localStorage.removeItem('notification-status');
        log('🗑️ Authentification effacée');
        updateStatus('🗑️ Authentification effacée', 'info');
    };

    const testNotification = async () => {
        log('🔔 Test de notification...');

        const userId = localStorage.getItem('userId');
        if (!userId) {
            log('❌ Aucun utilisateur authentifié pour le test');
            updateStatus('❌ Aucun utilisateur authentifié pour le test', 'error');
            return;
        }

        try {
            const response = await fetch('/api/notifications/test', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-id': userId
                }
            });

            const result = await response.json();
            log(`📡 Réponse du serveur: ${response.status} ${JSON.stringify(result)}`);

            if (response.ok) {
                updateStatus('✅ Test de notification envoyé', 'success');
            } else {
                updateStatus(`❌ Erreur: ${result.error}`, 'error');
            }
        } catch (error: any) {
            log(`❌ Erreur lors du test: ${error.message}`);
            updateStatus(`❌ Erreur: ${error.message}`, 'error');
        }
    };

    const testSubscription = async () => {
        log('📱 Test d\'abonnement aux notifications...');

        const userId = localStorage.getItem('userId');
        if (!userId) {
            log('❌ Aucun utilisateur authentifié pour le test');
            updateStatus('❌ Aucun utilisateur authentifié pour le test', 'error');
            return;
        }

        try {
            // Simuler un abonnement
            const mockSubscription = {
                endpoint: 'https://fcm.googleapis.com/fcm/send/test-endpoint',
                keys: {
                    p256dh: 'test-p256dh-key',
                    auth: 'test-auth-key'
                }
            };

            const response = await fetch('/api/notifications/subscribe', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-id': userId
                },
                body: JSON.stringify({
                    subscription: mockSubscription
                })
            });

            const result = await response.json();
            log(`📡 Réponse du serveur: ${response.status} ${JSON.stringify(result)}`);

            if (response.ok) {
                updateStatus('✅ Test d\'abonnement réussi', 'success');
            } else {
                updateStatus(`❌ Erreur: ${result.error}`, 'error');
            }
        } catch (error: any) {
            log(`❌ Erreur lors du test d'abonnement: ${error.message}`);
            updateStatus(`❌ Erreur: ${error.message}`, 'error');
        }
    };

    const createRealSubscription = async () => {
        log('🔐 Création d\'un vrai abonnement push...');

        const userId = localStorage.getItem('userId');
        if (!userId) {
            log('❌ Aucun utilisateur authentifié');
            updateStatus('❌ Aucun utilisateur authentifié', 'error');
            return;
        }

        try {
            // Vérifier le support des notifications
            log('🔍 Vérification du support des notifications...');
            if (!('serviceWorker' in navigator)) {
                log('❌ Service Worker non supporté');
                updateStatus('❌ Service Worker non supporté', 'error');
                return;
            }
            if (!('PushManager' in window)) {
                log('❌ PushManager non supporté');
                updateStatus('❌ PushManager non supporté', 'error');
                return;
            }
            if (!('Notification' in window)) {
                log('❌ Notification non supporté');
                updateStatus('❌ Notification non supporté', 'error');
                return;
            }
            log('✅ Support des notifications OK');

            // Vérifier les permissions
            log(`🔍 Permission actuelle: ${Notification.permission}`);
            if (Notification.permission === 'denied') {
                log('❌ Permissions de notification refusées');
                updateStatus('❌ Permissions de notification refusées', 'error');
                return;
            }

            // Demander les permissions si nécessaire
            if (Notification.permission === 'default') {
                log('🔔 Demande de permission...');
                const permission = await Notification.requestPermission();
                log(`📣 Résultat de la demande: ${permission}`);
                if (permission !== 'granted') {
                    log('❌ Permission refusée');
                    updateStatus('❌ Permission refusée', 'error');
                    return;
                }
                log('✅ Permission accordée');
            } else {
                log('✅ Permission déjà accordée');
            }

            // Attendre que le Service Worker soit prêt
            log('⏳ Attente du Service Worker...');
            const registration = await navigator.serviceWorker.ready;
            log('✅ Service Worker prêt');
            log(`🔍 Service Worker ID: ${registration.active?.scriptURL}`);

            // Vérifier s'il y a déjà un abonnement
            log('🔍 Vérification de l\'abonnement existant...');
            const existingSubscription = await registration.pushManager.getSubscription();
            if (existingSubscription) {
                log('⚠️ Abonnement existant trouvé, suppression...');
                await existingSubscription.unsubscribe();
                log('✅ Ancien abonnement supprimé');
            } else {
                log('✅ Aucun abonnement existant');
            }

            // Récupérer la clé VAPID
            log('🔍 Récupération de la clé VAPID...');
            const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
            if (!vapidPublicKey) {
                log('❌ Clé VAPID manquante');
                updateStatus('❌ Clé VAPID manquante', 'error');
                return;
            }
            log(`✅ Clé VAPID trouvée: ${vapidPublicKey.substring(0, 20)}...`);

            // Convertir la clé VAPID
            const urlBase64ToUint8Array = (base64String: string) => {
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
            };

            // Créer l'abonnement
            log('🔐 Création de l\'abonnement push...');
            const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey);
            log(`🔍 Clé convertie: ${applicationServerKey.length} bytes`);

            const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: applicationServerKey,
            });

            log('✅ Abonnement créé côté client');
            log(`🔍 Endpoint: ${subscription.endpoint.substring(0, 50)}...`);
            log(`🔍 Clés: p256dh=${subscription.keys.p256dh.length} chars, auth=${subscription.keys.auth.length} chars`);

            // Sauvegarder sur le serveur
            log('📡 Sauvegarde sur le serveur...');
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

            const result = await response.json();
            log(`📡 Réponse du serveur: ${response.status} ${JSON.stringify(result)}`);

            if (response.ok) {
                updateStatus('✅ Vrai abonnement créé avec succès', 'success');
                log('✅ Abonnement sauvegardé sur le serveur');
            } else {
                updateStatus(`❌ Erreur: ${result.error}`, 'error');
            }
        } catch (error: any) {
            log(`❌ Erreur lors de la création: ${error.message}`);
            log(`🔍 Stack trace: ${error.stack}`);
            updateStatus(`❌ Erreur: ${error.message}`, 'error');
        }
    };

    const cleanupSubscriptions = async () => {
        log('🧹 Nettoyage des abonnements invalides...');

        const userId = localStorage.getItem('userId');
        if (!userId) {
            log('❌ Aucun utilisateur authentifié pour le nettoyage');
            updateStatus('❌ Aucun utilisateur authentifié pour le nettoyage', 'error');
            return;
        }

        try {
            const response = await fetch('/api/notifications/cleanup', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    userId
                })
            });

            const result = await response.json();
            log(`📡 Réponse du serveur: ${response.status} ${JSON.stringify(result)}`);

            if (response.ok) {
                updateStatus(`✅ Nettoyage réussi: ${result.deletedCount} abonnements supprimés`, 'success');
            } else {
                updateStatus(`❌ Erreur: ${result.error}`, 'error');
            }
        } catch (error: any) {
            log(`❌ Erreur lors du nettoyage: ${error.message}`);
            updateStatus(`❌ Erreur: ${error.message}`, 'error');
        }
    };

    const checkStatus = async () => {
        log('📊 Vérification du statut des abonnements...');

        const userId = localStorage.getItem('userId');
        if (!userId) {
            log('❌ Aucun utilisateur authentifié pour la vérification');
            updateStatus('❌ Aucun utilisateur authentifié pour la vérification', 'error');
            return;
        }

        try {
            const response = await fetch(`/api/notifications/status?userId=${userId}`);
            const result = await response.json();
            log(`📡 Réponse du serveur: ${response.status} ${JSON.stringify(result, null, 2)}`);

            if (response.ok) {
                const status = result;
                updateStatus(`📊 Statut: ${status.totalSubscriptions} total, ${status.activeSubscriptions} actifs, ${status.validSubscriptions} valides`, 'success');

                // Log détaillé des abonnements
                status.subscriptions.forEach((sub: any, index: number) => {
                    log(`📱 Abonnement ${index + 1}: ${sub.isActive ? '✅' : '❌'} actif, ${sub.isValid ? '✅' : '❌'} valide, p256dh: ${sub.p256dhLength} chars, auth: ${sub.authLength} chars`);
                });
            } else {
                updateStatus(`❌ Erreur: ${result.error}`, 'error');
            }
        } catch (error: any) {
            log(`❌ Erreur lors de la vérification: ${error.message}`);
            updateStatus(`❌ Erreur: ${error.message}`, 'error');
        }
    };

    const checkServiceWorker = async () => {
        log('🔧 Vérification du Service Worker...');

        try {
            // Vérifier le support
            if (!('serviceWorker' in navigator)) {
                log('❌ Service Worker non supporté');
                updateStatus('❌ Service Worker non supporté', 'error');
                return;
            }
            log('✅ Service Worker supporté');

            // Vérifier l'enregistrement
            const registrations = await navigator.serviceWorker.getRegistrations();
            log(`🔍 ${registrations.length} Service Worker(s) enregistré(s)`);

            registrations.forEach((reg, index) => {
                log(`📱 SW ${index + 1}: ${reg.active ? '✅' : '❌'} actif, script: ${reg.active?.scriptURL || 'N/A'}`);
            });

            // Vérifier le Service Worker prêt
            const registration = await navigator.serviceWorker.ready;
            log('✅ Service Worker prêt');
            log(`🔍 SW actif: ${registration.active?.scriptURL || 'N/A'}`);

            // Vérifier l'abonnement existant
            const subscription = await registration.pushManager.getSubscription();
            if (subscription) {
                log('✅ Abonnement existant côté client');
                log(`🔍 Endpoint: ${subscription.endpoint.substring(0, 50)}...`);
                log(`🔍 Clés: p256dh=${subscription.keys.p256dh.length} chars, auth=${subscription.keys.auth.length} chars`);
            } else {
                log('❌ Aucun abonnement côté client');
            }

            updateStatus('✅ Vérification Service Worker terminée', 'success');
        } catch (error: any) {
            log(`❌ Erreur lors de la vérification SW: ${error.message}`);
            updateStatus(`❌ Erreur SW: ${error.message}`, 'error');
        }
    };

    const updateServiceWorker = async () => {
        log('🔄 Mise à jour du Service Worker...');

        try {
            if (!('serviceWorker' in navigator)) {
                log('❌ Service Worker non supporté');
                updateStatus('❌ Service Worker non supporté', 'error');
                return;
            }

            // Désenregistrer tous les Service Workers existants
            const registrations = await navigator.serviceWorker.getRegistrations();
            log(`🗑️ Suppression de ${registrations.length} Service Worker(s) existant(s)`);

            for (const registration of registrations) {
                await registration.unregister();
                log('🗑️ Service Worker désenregistré');
            }

            // Attendre un peu
            await new Promise(resolve => setTimeout(resolve, 1000));

            // Réenregistrer le Service Worker
            log('📝 Réenregistrement du Service Worker...');
            const newRegistration = await navigator.serviceWorker.register('/sw.js');
            log('✅ Service Worker réenregistré');

            // Attendre que le nouveau Service Worker soit prêt
            log('⏳ Attente de l\'activation...');
            await newRegistration.update();
            await navigator.serviceWorker.ready;
            log('✅ Nouveau Service Worker prêt');

            updateStatus('✅ Service Worker mis à jour avec succès', 'success');
        } catch (error: any) {
            log(`❌ Erreur lors de la mise à jour SW: ${error.message}`);
            updateStatus(`❌ Erreur mise à jour SW: ${error.message}`, 'error');
        }
    };

    useEffect(() => {
        log('🚀 Page chargée, vérification automatique...');
        checkAuth();
    }, []);

    return (
        <div className="min-h-screen bg-gray-100 p-4">
            <div className="max-w-2xl mx-auto bg-white rounded-lg shadow p-6">
                <h1 className="text-2xl font-bold mb-6">🔍 Test Authentification Mobile</h1>

                {status && (
                    <div className={`p-4 mb-4 rounded ${status.includes('✅') ? 'bg-green-100 text-green-800' :
                        status.includes('❌') ? 'bg-red-100 text-red-800' :
                            'bg-blue-100 text-blue-800'
                        }`}>
                        {status}
                    </div>
                )}

                <div className="grid grid-cols-2 gap-4 mb-6">
                    <button
                        onClick={checkAuth}
                        className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
                    >
                        🔍 Vérifier Authentification
                    </button>
                    <button
                        onClick={setTestUser}
                        className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
                    >
                        👤 Définir Utilisateur Test
                    </button>
                    <button
                        onClick={clearAuth}
                        className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
                    >
                        🗑️ Effacer Authentification
                    </button>
                    <button
                        onClick={testNotification}
                        className="bg-purple-500 text-white px-4 py-2 rounded hover:bg-purple-600"
                    >
                        🔔 Test Notification
                    </button>
                    <button
                        onClick={testSubscription}
                        className="bg-orange-500 text-white px-4 py-2 rounded hover:bg-orange-600"
                    >
                        📱 Test Abonnement
                    </button>
                    <button
                        onClick={createRealSubscription}
                        className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
                    >
                        🔐 Créer Vrai Abonnement
                    </button>
                    <button
                        onClick={cleanupSubscriptions}
                        className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
                    >
                        🧹 Nettoyer Abonnements
                    </button>
                    <button
                        onClick={checkStatus}
                        className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
                    >
                        📊 Vérifier Statut
                    </button>
                    <button
                        onClick={checkServiceWorker}
                        className="bg-purple-500 text-white px-4 py-2 rounded hover:bg-purple-600"
                    >
                        🔧 Vérifier SW
                    </button>
                    <button
                        onClick={updateServiceWorker}
                        className="bg-orange-500 text-white px-4 py-2 rounded hover:bg-orange-600"
                    >
                        🔄 Mettre à jour SW
                    </button>
                </div>

                <h3 className="text-lg font-semibold mb-2">📋 Logs</h3>
                <div className="bg-gray-100 border border-gray-300 p-4 rounded font-mono text-sm max-h-96 overflow-y-auto">
                    {logs.map((log, index) => (
                        <div key={index} className="mb-1">
                            {log}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
} 
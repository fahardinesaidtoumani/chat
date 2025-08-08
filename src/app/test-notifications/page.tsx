'use client';

import { useState, useEffect } from 'react';
import NotificationSettings from '@/components/notifications/NotificationSettings';
import { usePushNotifications } from '@/hooks/usePushNotifications';

/**
 * Page de test complète pour les notifications push
 */

export default function TestNotificationsPage() {
    const { isSupported, isSubscribed } = usePushNotifications();
    const [testResults, setTestResults] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    const addTestResult = (message: string) => {
        setTestResults(prev => [...prev, `${new Date().toLocaleTimeString()} - ${message}`]);
    };

    const runFullTest = async () => {
        setIsLoading(true);
        setTestResults([]);

        addTestResult('🧪 Début des tests...');

        try {
            // Test 1: Support du navigateur
            addTestResult(`✅ Support navigateur: ${isSupported ? 'OUI' : 'NON'}`);

            // Test 2: Permission
            const permission = typeof window !== 'undefined' ? Notification.permission : 'unknown';
            addTestResult(`📋 Permission: ${permission}`);

            // Test 3: Abonnement
            addTestResult(`📱 Abonnement: ${isSubscribed ? 'ACTIF' : 'INACTIF'}`);

            // Test 4: Service Worker
            if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
                try {
                    const registration = await navigator.serviceWorker.ready;
                    addTestResult(`✅ Service Worker: ${registration ? 'PRÊT' : 'NON PRÊT'}`);
                } catch (error) {
                    addTestResult(`❌ Service Worker: ERREUR`);
                }
            } else {
                addTestResult('❌ Service Worker: NON SUPPORTÉ');
            }

            // Test 5: Clés VAPID
            const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
            addTestResult(`🔑 Clé VAPID: ${vapidKey ? 'CONFIGURÉE' : 'MANQUANTE'}`);

            // Test 6: Test API
            if (isSubscribed) {
                try {
                    const response = await fetch('/api/notifications/test', {
                        method: 'POST',
                    });

                    if (response.ok) {
                        addTestResult('✅ Test API: SUCCÈS');
                        addTestResult('📨 Notification de test envoyée !');
                    } else {
                        addTestResult('❌ Test API: ÉCHEC');
                    }
                } catch (error) {
                    addTestResult('❌ Test API: ERREUR RÉSEAU');
                }
            } else {
                addTestResult('⏭️ Test API: Abonnement requis');
            }

            addTestResult('🏁 Tests terminés !');

        } catch (error) {
            addTestResult(`❌ Erreur: ${error}`);
        } finally {
            setIsLoading(false);
        }
    };

    const clearResults = () => {
        setTestResults([]);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4">
            <div className="max-w-4xl mx-auto space-y-6">
                {/* En-tête */}
                <div className="glass-panel p-6">
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">
                        🧪 Test des Notifications Push
                    </h1>
                    <p className="text-gray-600">
                        Cette page permet de tester et configurer les notifications push de votre application.
                    </p>
                </div>

                {/* Informations système */}
                <div className="glass-panel p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">
                        📋 Informations Système
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Navigateur supporté:</span>
                                <span className={`text-sm font-medium ${isSupported ? 'text-green-600' : 'text-red-600'}`}>
                                    {isSupported ? '✅ Oui' : '❌ Non'}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Permission:</span>
                                <span className={`text-sm font-medium ${!isMounted ? 'text-gray-600' :
                                        Notification.permission === 'granted' ? 'text-green-600' :
                                            Notification.permission === 'denied' ? 'text-red-600' : 'text-yellow-600'
                                    }`}>
                                    {!isMounted && '⏳ Chargement...'}
                                    {isMounted && Notification.permission === 'granted' && '✅ Accordée'}
                                    {isMounted && Notification.permission === 'denied' && '❌ Refusée'}
                                    {isMounted && Notification.permission === 'default' && '⏳ En attente'}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Abonnement:</span>
                                <span className={`text-sm font-medium ${isSubscribed ? 'text-green-600' : 'text-gray-600'}`}>
                                    {isSubscribed ? '✅ Actif' : '❌ Inactif'}
                                </span>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Service Worker:</span>
                                <span className="text-sm font-medium text-green-600">
                                    {'serviceWorker' in navigator ? '✅ Supporté' : '❌ Non supporté'}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-sm text-gray-600">Clé VAPID:</span>
                                <span className="text-sm font-medium text-green-600">
                                    {process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ? '✅ Configurée' : '❌ Manquante'}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-sm text-gray-600">User Agent:</span>
                                <span className="text-xs text-gray-500 truncate max-w-32">
                                    {navigator.userAgent.substring(0, 30)}...
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Configuration des notifications */}
                <NotificationSettings />

                {/* Tests automatiques */}
                <div className="glass-panel p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold text-gray-900">
                            🚀 Tests Automatiques
                        </h2>
                        <div className="space-x-2">
                            <button
                                onClick={runFullTest}
                                disabled={isLoading}
                                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 transition-colors"
                            >
                                {isLoading ? '⏳ Test en cours...' : '▶️ Lancer les tests'}
                            </button>
                            <button
                                onClick={clearResults}
                                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                            >
                                🗑️ Effacer
                            </button>
                        </div>
                    </div>

                    {/* Résultats des tests */}
                    {testResults.length > 0 && (
                        <div className="bg-gray-900 text-green-400 rounded-lg p-4 font-mono text-sm max-h-64 overflow-y-auto">
                            {testResults.map((result, index) => (
                                <div key={index} className="mb-1">
                                    {result}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Instructions */}
                <div className="glass-panel p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">
                        📖 Instructions de Test
                    </h2>
                    <div className="space-y-4">
                        <div className="border-l-4 border-blue-500 pl-4">
                            <h3 className="font-medium text-gray-900">1. Configuration initiale</h3>
                            <p className="text-sm text-gray-600 mt-1">
                                Assurez-vous que les clés VAPID sont configurées dans votre fichier .env.local
                            </p>
                        </div>
                        <div className="border-l-4 border-green-500 pl-4">
                            <h3 className="font-medium text-gray-900">2. Activation des notifications</h3>
                            <p className="text-sm text-gray-600 mt-1">
                                Cliquez sur "Activer les notifications" et accordez la permission à votre navigateur
                            </p>
                        </div>
                        <div className="border-l-4 border-purple-500 pl-4">
                            <h3 className="font-medium text-gray-900">3. Test des notifications</h3>
                            <p className="text-sm text-gray-600 mt-1">
                                Utilisez les boutons de test pour vérifier que tout fonctionne correctement
                            </p>
                        </div>
                        <div className="border-l-4 border-orange-500 pl-4">
                            <h3 className="font-medium text-gray-900">4. Test en conditions réelles</h3>
                            <p className="text-sm text-gray-600 mt-1">
                                Ouvrez une autre session de chat et envoyez un message pour tester les notifications automatiques
                            </p>
                        </div>
                    </div>
                </div>

                {/* Commandes utiles */}
                <div className="glass-panel p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">
                        💻 Commandes Utiles
                    </h2>
                    <div className="space-y-2 text-sm">
                        <div className="bg-gray-100 p-2 rounded font-mono">
                            node scripts/generate-vapid-keys.js
                        </div>
                        <p className="text-gray-600">Génère les clés VAPID nécessaires</p>

                        <div className="bg-gray-100 p-2 rounded font-mono mt-4">
                            node scripts/test-notifications.js [userId]
                        </div>
                        <p className="text-gray-600">Teste les notifications depuis le serveur</p>
                    </div>
                </div>
            </div>
        </div>
    );
}

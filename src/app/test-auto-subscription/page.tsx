'use client';

import { useEffect, useState } from 'react';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { NotificationDebugUtils } from '@/lib/notification-debug';

/**
 * Page de test pour vérifier l'auto-abonnement
 */
export default function TestAutoSubscription() {
    const {
        isSupported,
        permission,
        isSubscribed,
        isLoading,
        error,
        subscription,
        subscribe,
        refresh
    } = usePushNotifications();

    const [debugInfo, setDebugInfo] = useState<any>(null);

    // Afficher l'état actuel
    useEffect(() => {
        const updateDebugInfo = async () => {
            if (typeof window !== 'undefined') {
                const info = {
                    browserPermission: Notification?.permission || 'non-disponible',
                    hookPermission: permission,
                    localStorage: localStorage.getItem('notification-status'),
                    sessionStorage: sessionStorage.getItem('notification-prompt-dismissed'),
                    userId: localStorage.getItem('userId'),
                    isSupported,
                    isSubscribed,
                    hasSubscription: !!subscription,
                    isLoading,
                    error
                };
                setDebugInfo(info);
            }
        };

        updateDebugInfo();

        // Mettre à jour toutes les 2 secondes
        const interval = setInterval(updateDebugInfo, 2000);
        return () => clearInterval(interval);
    }, [permission, isSupported, isSubscribed, subscription, isLoading, error]);

    return (
        <div className="min-h-screen bg-gray-50 p-8">
            <div className="max-w-4xl mx-auto">
                <h1 className="text-3xl font-bold text-gray-900 mb-8">
                    🔧 Test Auto-Abonnement Notifications
                </h1>

                {/* État actuel */}
                <div className="bg-white rounded-lg shadow p-6 mb-6">
                    <h2 className="text-xl font-semibold mb-4">📊 État Actuel</h2>
                    {debugInfo && (
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <strong>Permission Navigateur:</strong>
                                <span className={`ml-2 px-2 py-1 rounded text-sm ${debugInfo.browserPermission === 'granted'
                                    ? 'bg-green-100 text-green-800'
                                    : debugInfo.browserPermission === 'denied'
                                        ? 'bg-red-100 text-red-800'
                                        : 'bg-yellow-100 text-yellow-800'
                                    }`}>
                                    {debugInfo.browserPermission}
                                </span>
                            </div>
                            <div>
                                <strong>Permission Hook:</strong>
                                <span className="ml-2">{debugInfo.hookPermission}</span>
                            </div>
                            <div>
                                <strong>UserID:</strong>
                                <span className={`ml-2 px-2 py-1 rounded text-sm ${debugInfo.userId === 'fahardine'
                                    ? 'bg-green-100 text-green-800'
                                    : debugInfo.userId === 'temp-user-id'
                                        ? 'bg-red-100 text-red-800'
                                        : 'bg-yellow-100 text-yellow-800'
                                    }`}>
                                    {debugInfo.userId || 'vide'}
                                </span>
                            </div>
                            <div>
                                <strong>Support:</strong>
                                <span className={`ml-2 ${debugInfo.isSupported ? 'text-green-600' : 'text-red-600'}`}>
                                    {debugInfo.isSupported ? '✅ Oui' : '❌ Non'}
                                </span>
                            </div>
                            <div>
                                <strong>Abonné:</strong>
                                <span className={`ml-2 ${debugInfo.isSubscribed ? 'text-green-600' : 'text-red-600'}`}>
                                    {debugInfo.isSubscribed ? '✅ Oui' : '❌ Non'}
                                </span>
                            </div>
                            <div>
                                <strong>LocalStorage:</strong>
                                <span className="ml-2">{debugInfo.localStorage || 'vide'}</span>
                            </div>
                            <div>
                                <strong>SessionStorage:</strong>
                                <span className="ml-2">{debugInfo.sessionStorage || 'vide'}</span>
                            </div>
                        </div>
                    )}

                    {isLoading && (
                        <div className="mt-4 p-3 bg-blue-100 text-blue-800 rounded">
                            🔄 Chargement en cours...
                        </div>
                    )}

                    {error && (
                        <div className="mt-4 p-3 bg-red-100 text-red-800 rounded">
                            ❌ Erreur: {error}
                        </div>
                    )}
                </div>

                {/* Actions de test */}
                <div className="bg-white rounded-lg shadow p-6 mb-6">
                    <h2 className="text-xl font-semibold mb-4">🧪 Actions de Test</h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <button
                            onClick={() => refresh?.()}
                            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                        >
                            🔄 Rafraîchir État
                        </button>

                        <button
                            onClick={() => NotificationDebugUtils.forceRegisterServiceWorker()}
                            className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
                        >
                            🔧 Forcer Enregistrement SW
                        </button>

                        <button
                            onClick={() => NotificationDebugUtils.checkServiceWorkerStatus()}
                            className="px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-800"
                        >
                            🔍 Vérifier Service Worker
                        </button>

                        <button
                            onClick={() => NotificationDebugUtils.showCurrentState()}
                            className="px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-800"
                        >
                            📊 Afficher État Console
                        </button>

                        <button
                            onClick={() => NotificationDebugUtils.syncPermissionWithStorage()}
                            className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600"
                        >
                            🔄 Synchroniser Permission
                        </button>

                        <button
                            onClick={() => NotificationDebugUtils.forceSubscribeForFahardine()}
                            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
                        >
                            🚀 Abonnement Fahardine
                        </button>

                        <button
                            onClick={() => NotificationDebugUtils.forceSubscribe()}
                            className="px-4 py-2 bg-green-700 text-white rounded hover:bg-green-800"
                        >
                            🚀 Forcer Abonnement (Général)
                        </button>

                        <button
                            onClick={() => NotificationDebugUtils.resetNotifications()}
                            className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
                        >
                            🗑️ Réinitialiser
                        </button>

                        <button
                            onClick={() => NotificationDebugUtils.resetAutoSubscriptionFlag()}
                            className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600"
                        >
                            🔄 Reset Flag Auto-Abonnement
                        </button>

                        <button
                            onClick={() => subscribe()}
                            className="px-4 py-2 bg-orange-700 text-white rounded hover:bg-orange-800"
                            disabled={isLoading}
                        >
                            📱 Abonnement Normal
                        </button>

                        <button
                            onClick={() => {
                                localStorage.removeItem('notification-status');
                                sessionStorage.removeItem('notification-prompt-dismissed');
                                window.location.reload();
                            }}
                            className="px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600"
                        >
                            🔄 Reset & Reload
                        </button>

                        <button
                            onClick={() => {
                                localStorage.setItem('userId', 'fahardine');
                                console.log('👤 UserID défini sur: fahardine');
                                setTimeout(() => refresh?.(), 500);
                            }}
                            className="px-4 py-2 bg-indigo-500 text-white rounded hover:bg-indigo-600"
                        >
                            👤 Set UserID: fahardine
                        </button>

                        <button
                            onClick={() => {
                                if ('Notification' in window) {
                                    Notification.requestPermission().then(permission => {
                                        console.log('Permission demandée:', permission);
                                    });
                                }
                            }}
                            className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600"
                        >
                            🔔 Demander Permission
                        </button>
                    </div>
                </div>

                {/* Test de notifications */}
                <div className="bg-white rounded-lg shadow p-6 mb-6">
                    <h2 className="text-xl font-semibold mb-4">📨 Test d'Envoi de Notifications</h2>
                    <div className="space-y-4">
                        <div className="bg-gray-50 p-4 rounded">
                            <h3 className="font-medium mb-2">Test rapide :</h3>
                            <div className="flex gap-2 flex-wrap">
                                <button
                                    onClick={() => NotificationDebugUtils.testNotificationForFahardine()}
                                    className="px-3 py-2 bg-green-500 text-white rounded text-sm hover:bg-green-600"
                                >
                                    🎯 Tester Fahardine
                                </button>
                                <button
                                    onClick={() => {
                                        const userId = localStorage.getItem('userId') || 'temp-user-id';
                                        NotificationDebugUtils.testNotificationForUser(userId);
                                    }}
                                    className="px-3 py-2 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
                                >
                                    📱 Tester Utilisateur Actuel
                                </button>
                            </div>
                        </div>

                        <div className="bg-gray-50 p-4 rounded">
                            <h3 className="font-medium mb-2">Test personnalisé :</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-2">
                                <input
                                    type="text"
                                    placeholder="UserID (ex: fahardine)"
                                    className="px-3 py-2 border rounded text-sm"
                                    id="test-userId"
                                />
                                <input
                                    type="text"
                                    placeholder="Titre (optionnel)"
                                    className="px-3 py-2 border rounded text-sm"
                                    id="test-title"
                                />
                                <input
                                    type="text"
                                    placeholder="Message (optionnel)"
                                    className="px-3 py-2 border rounded text-sm"
                                    id="test-message"
                                />
                            </div>
                            <button
                                onClick={() => {
                                    const userId = (document.getElementById('test-userId') as HTMLInputElement)?.value || 'fahardine';
                                    const title = (document.getElementById('test-title') as HTMLInputElement)?.value;
                                    const message = (document.getElementById('test-message') as HTMLInputElement)?.value;
                                    NotificationDebugUtils.testNotificationForUser(userId, message, title);
                                }}
                                className="px-4 py-2 bg-purple-500 text-white rounded text-sm hover:bg-purple-600"
                            >
                                🚀 Envoyer Test Personnalisé
                            </button>
                        </div>

                        <div className="text-sm text-gray-600">
                            <p><strong>💡 Conseil :</strong> Pour tester, assure-toi que l'utilisateur cible est abonné aux notifications.</p>
                            <p><strong>📱 API Endpoint :</strong> <code>POST /api/notifications/test</code></p>
                            <p><strong>📋 Payload :</strong> <code>{`{"userId": "fahardine", "title": "Mon titre", "message": "Mon message"}`}</code></p>
                        </div>
                    </div>
                </div>

                {/* Instructions */}
                <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-xl font-semibold mb-4">📖 Instructions de Test</h2>
                    <div className="space-y-3 text-gray-700">
                        <p><strong>Pour tester le cas de fahardine :</strong></p>
                        <ol className="list-decimal list-inside space-y-2 ml-4">
                            <li>Cliquer sur "👤 Set UserID: fahardine" pour définir l'utilisateur</li>
                            <li>Cliquer sur "� Forcer Enregistrement SW" si le Service Worker pose problème</li>
                            <li>Cliquer sur "�🔍 Vérifier Service Worker" pour s'assurer qu'il est prêt</li>
                            <li>Ouvrir la console (F12) pour voir les logs détaillés</li>
                            <li>Vérifier que Permission Navigateur = <code>granted</code> et UserID = <code>fahardine</code></li>
                            <li>Si l'auto-abonnement ne se déclenche pas, cliquer sur "🚀 Abonnement Fahardine"</li>
                            <li>Si ça reste bloqué, utiliser "🔄 Reset Flag Auto-Abonnement" puis recommencer</li>
                        </ol>

                        <p className="mt-4"><strong>Scénarios de test :</strong></p>
                        <ul className="list-disc list-inside space-y-1 ml-4">
                            <li><strong>Reset complet :</strong> "🗑️ Réinitialiser" puis "🔔 Demander Permission"</li>
                            <li><strong>Permission accordée manuellement :</strong> F12 → Application → Notifications → Autoriser</li>
                            <li><strong>Désynchronisation :</strong> Vérifier si localStorage et permission navigateur diffèrent</li>
                        </ul>

                        <p className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
                            💡 <strong>Astuce :</strong> Les utilitaires de debug sont aussi disponibles dans la console via <code>window.NotificationDebug</code>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

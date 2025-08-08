'use client';

import { useState } from 'react';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { BellIcon, BellSlashIcon, CheckCircleIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';

/**
 * Composant pour gérer les paramètres de notifications push
 */

export default function NotificationSettings() {
    const {
        isSupported,
        permission,
        isSubscribed,
        isLoading,
        error,
        subscribe,
        unsubscribe,
        testNotification,
    } = usePushNotifications();

    const [testLoading, setTestLoading] = useState(false);
    const [testMessage, setTestMessage] = useState<string | null>(null);

    const handleToggleSubscription = async () => {
        if (isSubscribed) {
            await unsubscribe();
        } else {
            await subscribe();
        }
    };

    const handleTestNotification = async () => {
        setTestLoading(true);
        setTestMessage(null);

        const success = await testNotification();

        setTestMessage(
            success
                ? '✅ Notification de test envoyée !'
                : '❌ Erreur lors du test'
        );

        setTestLoading(false);

        // Effacer le message après 3 secondes
        setTimeout(() => setTestMessage(null), 3000);
    };

    // Rendu conditionnel pour les navigateurs non supportés
    if (!isSupported) {
        return (
            <div className="glass-panel p-6">
                <div className="flex items-center space-x-3 text-red-600">
                    <ExclamationTriangleIcon className="w-6 h-6" />
                    <div>
                        <h3 className="font-semibold">Notifications non supportées</h3>
                        <p className="text-sm text-gray-600">
                            Votre navigateur ne supporte pas les notifications push.
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="glass-panel p-6 space-y-6">
            <div className="flex items-center space-x-3">
                <BellIcon className="w-6 h-6 text-blue-500" />
                <h2 className="text-lg font-semibold text-gray-900">
                    Notifications Push
                </h2>
            </div>

            {/* État des permissions */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">
                        Permission du navigateur
                    </span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${permission === 'granted'
                            ? 'bg-green-100 text-green-800'
                            : permission === 'denied'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-yellow-100 text-yellow-800'
                        }`}>
                        {permission === 'granted' && '✅ Accordée'}
                        {permission === 'denied' && '❌ Refusée'}
                        {permission === 'default' && '⏳ En attente'}
                    </span>
                </div>

                <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">
                        Abonnement actif
                    </span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${isSubscribed
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                        {isSubscribed ? '✅ Activé' : '❌ Désactivé'}
                    </span>
                </div>
            </div>

            {/* Message d'erreur */}
            {error && (
                <div className="p-4 rounded-lg bg-red-50 border border-red-200">
                    <div className="flex items-center space-x-2">
                        <ExclamationTriangleIcon className="w-5 h-5 text-red-500" />
                        <p className="text-sm text-red-700">{error}</p>
                    </div>
                </div>
            )}

            {/* Message de test */}
            {testMessage && (
                <div className={`p-4 rounded-lg border ${testMessage.includes('✅')
                        ? 'bg-green-50 border-green-200 text-green-700'
                        : 'bg-red-50 border-red-200 text-red-700'
                    }`}>
                    <p className="text-sm">{testMessage}</p>
                </div>
            )}

            {/* Contrôles */}
            <div className="space-y-4">
                {/* Bouton principal */}
                <button
                    onClick={handleToggleSubscription}
                    disabled={isLoading || permission === 'denied'}
                    className={`w-full px-4 py-3 rounded-lg font-medium transition-all flex items-center justify-center space-x-2 ${isSubscribed
                            ? 'bg-red-500 hover:bg-red-600 text-white'
                            : 'bg-blue-500 hover:bg-blue-600 text-white'
                        } ${(isLoading || permission === 'denied')
                            ? 'opacity-50 cursor-not-allowed'
                            : 'hover:shadow-lg'
                        }`}
                >
                    {isLoading ? (
                        <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            <span>En cours...</span>
                        </>
                    ) : isSubscribed ? (
                        <>
                            <BellSlashIcon className="w-5 h-5" />
                            <span>Désactiver les notifications</span>
                        </>
                    ) : (
                        <>
                            <BellIcon className="w-5 h-5" />
                            <span>Activer les notifications</span>
                        </>
                    )}
                </button>

                {/* Bouton de test */}
                {isSubscribed && (
                    <button
                        onClick={handleTestNotification}
                        disabled={testLoading}
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 hover:border-gray-400 text-gray-700 hover:text-gray-900 transition-colors flex items-center justify-center space-x-2"
                    >
                        {testLoading ? (
                            <>
                                <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                                <span>Test en cours...</span>
                            </>
                        ) : (
                            <>
                                <CheckCircleIcon className="w-4 h-4" />
                                <span>Tester les notifications</span>
                            </>
                        )}
                    </button>
                )}
            </div>

            {/* Informations supplémentaires */}
            <div className="pt-4 border-t border-gray-200">
                <h4 className="text-sm font-medium text-gray-900 mb-2">
                    À propos des notifications
                </h4>
                <ul className="text-xs text-gray-600 space-y-1">
                    <li>• Recevez des notifications même quand l'app est fermée</li>
                    <li>• Notifications uniquement pour les nouveaux messages</li>
                    <li>• Vous pouvez désactiver à tout moment</li>
                    <li>• Respecte les paramètres de votre navigateur</li>
                </ul>
            </div>

            {/* Instructions pour permission refusée */}
            {permission === 'denied' && (
                <div className="p-4 rounded-lg bg-yellow-50 border border-yellow-200">
                    <h4 className="text-sm font-medium text-yellow-800 mb-2">
                        Permission refusée
                    </h4>
                    <p className="text-xs text-yellow-700">
                        Pour activer les notifications, vous devez autoriser les notifications
                        dans les paramètres de votre navigateur, puis recharger la page.
                    </p>
                </div>
            )}
        </div>
    );
}

'use client';

import { useState, useEffect } from 'react';
import { NotificationDebugUtils } from '@/lib/notification-debug';

interface PushSubscription {
    id: string;
    endpoint: string;
    createdAt: string;
    isActive: boolean;
}

interface UserStat {
    id: string;
    username: string;
    shortId: string;
    isOnline: boolean;
    lastSeen: string;
    createdAt: string;
    subscriptions: PushSubscription[];
    subscriptionCount: number;
}

interface Stats {
    totalUsers: number;
    usersWithSubscriptions: number;
    totalActiveSubscriptions: number;
    adoptionRate: number;
    lastUpdated: string;
}

interface DebugData {
    success: boolean;
    stats: Stats;
    users: UserStat[];
}

export default function PushNotificationsDebug() {
    const [data, setData] = useState<DebugData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // S'assurer que le scroll fonctionne sur cette page
    useEffect(() => {
        // Ajouter des styles CSS spécifiques pour cette page
        const style = document.createElement('style');
        style.id = 'push-debug-scroll-fix';
        style.textContent = `
            /* Forcer le scroll pour la page de debug */
            body:has([data-page="push-debug"]) {
                overflow: auto !important;
                height: auto !important;
            }
            html:has([data-page="push-debug"]) {
                overflow: auto !important;
                height: auto !important;
            }
            /* Alternative pour les navigateurs qui ne supportent pas :has() */
            .push-debug-page-active body,
            .push-debug-page-active html {
                overflow: auto !important;
                height: auto !important;
            }
        `;
        document.head.appendChild(style);

        // Ajouter une classe au body pour identifier cette page
        document.body.classList.add('push-debug-page-active');

        // Forcer le scroll sur cette page spécifiquement
        const forceScrollOnPage = () => {
            document.body.style.setProperty('overflow', 'auto', 'important');
            document.documentElement.style.setProperty('overflow', 'auto', 'important');
        };

        forceScrollOnPage();

        // Observer les changements de styles qui pourraient bloquer le scroll
        const observer = new MutationObserver(() => {
            // Si le body a overflow:hidden, le forcer à auto pour cette page
            if (window.location.pathname === '/push-debug') {
                forceScrollOnPage();
            }
        });

        observer.observe(document.body, {
            attributes: true,
            attributeFilter: ['style', 'class']
        });

        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['style', 'class']
        });

        return () => {
            observer.disconnect();
            document.body.classList.remove('push-debug-page-active');
            const styleElement = document.getElementById('push-debug-scroll-fix');
            if (styleElement) {
                styleElement.remove();
            }
        };
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            setError(null);

            const response = await fetch('/api/notifications/debug');

            if (!response.ok) {
                throw new Error(`Erreur ${response.status}: ${response.statusText}`);
            }

            const result = await response.json();
            setData(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erreur inconnue');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleString('fr-FR');
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-900 p-6">
                <div className="max-w-6xl mx-auto">
                    <div className="flex items-center justify-center min-h-[400px]">
                        <div className="text-white">Chargement des données...</div>
                    </div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gray-900 p-6">
                <div className="max-w-6xl mx-auto">
                    <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-6">
                        <div className="text-center">
                            <h2 className="text-xl font-bold text-red-400 mb-2">Erreur</h2>
                            <p className="text-red-300 mb-4">{error}</p>
                            <button
                                onClick={fetchData}
                                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
                            >
                                🔄 Réessayer
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!data) return null;

    return (
        <div
            className="min-h-screen bg-gray-900 p-6"
            data-page="push-debug"
            style={{
                overflow: 'auto',
                maxHeight: '100vh',
                position: 'relative',
                zIndex: 1
            }}
        >
            <div className="max-w-6xl mx-auto" style={{ minHeight: 'calc(100vh - 3rem)' }}>
                {/* En-tête */}
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-white mb-2">
                            📊 Diagnostic Notifications Push
                        </h1>
                        <p className="text-gray-400">
                            Dernière mise à jour: {formatDate(data.stats.lastUpdated)}
                        </p>
                    </div>
                    <button
                        onClick={fetchData}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
                    >
                        🔄 Actualiser
                    </button>
                </div>

                {/* Statistiques générales */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-6">
                        <div className="flex items-center gap-3">
                            <div className="text-3xl">👥</div>
                            <div>
                                <p className="text-2xl font-bold text-white">
                                    {data.stats.totalUsers}
                                </p>
                                <p className="text-blue-300 text-sm">Utilisateurs total</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-green-900/20 border border-green-500/30 rounded-lg p-6">
                        <div className="flex items-center gap-3">
                            <div className="text-3xl">🔔</div>
                            <div>
                                <p className="text-2xl font-bold text-white">
                                    {data.stats.usersWithSubscriptions}
                                </p>
                                <p className="text-green-300 text-sm">Avec notifications</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-6">
                        <div className="flex items-center gap-3">
                            <div className="text-3xl">📱</div>
                            <div>
                                <p className="text-2xl font-bold text-white">
                                    {data.stats.totalActiveSubscriptions}
                                </p>
                                <p className="text-purple-300 text-sm">Abonnements actifs</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-orange-900/20 border border-orange-500/30 rounded-lg p-6">
                        <div className="flex items-center gap-3">
                            <div className="text-3xl">📈</div>
                            <div>
                                <p className="text-2xl font-bold text-white">
                                    {data.stats.adoptionRate}%
                                </p>
                                <p className="text-orange-300 text-sm">Taux d'adoption</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Liste des utilisateurs */}
                <div className="bg-gray-800/50 border border-gray-600/50 rounded-lg">
                    <div className="p-6 border-b border-gray-600/50">
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                            👤 Détail par utilisateur
                        </h2>
                    </div>
                    <div className="p-6">
                        {data.users.length === 0 ? (
                            <div className="text-center py-8">
                                <p className="text-gray-400">Aucun utilisateur trouvé</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {data.users.map((user) => (
                                    <div
                                        key={user.id}
                                        className="bg-gray-700/30 rounded-lg p-4 border border-gray-600/30"
                                    >
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-3 h-3 rounded-full ${user.isOnline ? 'bg-green-500' : 'bg-gray-400'}`} />
                                                <div>
                                                    <h3 className="text-white font-medium">
                                                        {user.username}
                                                    </h3>
                                                    <p className="text-gray-400 text-sm">
                                                        @{user.shortId} • Inscrit le {formatDate(user.createdAt)}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {user.subscriptionCount > 0 ? (
                                                    <span className="bg-green-500/20 text-green-300 px-3 py-1 rounded-full text-sm">
                                                        🔔 {user.subscriptionCount} abonnement{user.subscriptionCount > 1 ? 's' : ''}
                                                    </span>
                                                ) : (
                                                    <span className="bg-gray-500/20 text-gray-400 px-3 py-1 rounded-full text-sm">
                                                        Pas d'abonnement
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {user.subscriptions.length > 0 && (
                                            <div className="space-y-2">
                                                {user.subscriptions.map((sub, index) => (
                                                    <div
                                                        key={sub.id}
                                                        className="bg-gray-600/20 rounded p-3 text-sm"
                                                    >
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-gray-300">
                                                                📱 Appareil {index + 1}
                                                            </span>
                                                            <span className="text-gray-400">
                                                                {formatDate(sub.createdAt)}
                                                            </span>
                                                        </div>
                                                        <p className="text-gray-400 text-xs mt-1 font-mono">
                                                            {sub.endpoint}
                                                        </p>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Message si pas d'abonnements */}
                {data.stats.totalActiveSubscriptions === 0 && (
                    <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-6 mt-6">
                        <div className="text-center">
                            <h3 className="text-lg font-bold text-yellow-400 mb-2">
                                ⚠️ Aucun abonnement push trouvé
                            </h3>
                            <div className="text-yellow-300 space-y-1 mb-4">
                                <p>💡 <strong>Conseils de dépannage :</strong></p>
                                <p>1. Vérifiez que les utilisateurs sont bien connectés</p>
                                <p>2. Testez l'activation des notifications dans l'interface</p>
                                <p>3. Consultez les logs du navigateur (F12)</p>
                                <p>4. Vérifiez que HTTPS est activé</p>
                                <p>5. Assurez-vous que l'userId est bien envoyé dans les en-têtes</p>
                            </div>

                            {/* Outils de débogage */}
                            <div className="bg-gray-800/50 border border-gray-600/50 rounded-lg p-4 mt-4">
                                <h4 className="text-md font-bold text-white mb-3">🔧 Outils de débogage</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                                    <button
                                        onClick={() => NotificationDebugUtils.showCurrentState()}
                                        className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded text-sm"
                                    >
                                        📊 État actuel
                                    </button>
                                    <button
                                        onClick={() => NotificationDebugUtils.forceShowPrompt()}
                                        className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded text-sm"
                                    >
                                        🔔 Forcer prompt
                                    </button>
                                    <button
                                        onClick={() => NotificationDebugUtils.forceSubscribe()}
                                        className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 rounded text-sm"
                                    >
                                        🚀 Forcer abonnement
                                    </button>
                                    <button
                                        onClick={() => NotificationDebugUtils.resetNotifications()}
                                        className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded text-sm"
                                    >
                                        🗑️ Reset complet
                                    </button>
                                </div>
                                <p className="text-gray-400 text-xs mt-2">
                                    Consultez aussi la console (F12) pour plus d'infos - window.NotificationDebug
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

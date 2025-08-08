'use client';

import { useState, useEffect } from 'react';
import { useNotificationManager } from '@/hooks/useNotificationManager';
import { showNotificationPrompt } from '@/components/notifications/NotificationPrompt';
import Link from 'next/link';

export default function NotificationDiagnosticPage() {
    const notificationState = useNotificationManager();

    // État pour le rendu côté client uniquement
    const [isClient, setIsClient] = useState(false);

    const [storage, setStorage] = useState<{ [key: string]: string | null }>({});
    const [isLoading, setIsLoading] = useState(false);
    const [actionResult, setActionResult] = useState<string | null>(null);

    // Récupérer les données de localStorage et sessionStorage
    useEffect(() => {
        if (typeof window !== 'undefined') {
            // Indiquer que nous sommes côté client
            setIsClient(true);

            setStorage({
                'localStorage.notification-status': localStorage.getItem('notification-status'),
                'sessionStorage.notification-prompt-dismissed': sessionStorage.getItem('notification-prompt-dismissed'),
                'sessionStorage.has-reconnected': sessionStorage.getItem('has-reconnected'),
                'localStorage.userId': localStorage.getItem('userId'),
            });
        }
    }, []);

    const handleAction = async (action: string) => {
        setIsLoading(true);
        setActionResult(null);

        try {
            switch (action) {
                case 'subscribe':
                    const success = await notificationState.subscribe();
                    setActionResult(success ? '✅ Abonnement réussi' : '❌ Échec de l\'abonnement');
                    break;

                case 'test':
                    const testSuccess = await notificationState.testNotification();
                    setActionResult(testSuccess ? '✅ Notification de test envoyée' : '❌ Échec de l\'envoi');
                    break;

                case 'test-fahardine':
                    try {
                        const response = await fetch('/api/notifications/test/fahardine');
                        const data = await response.json();
                        if (response.ok) {
                            setActionResult(`✅ ${data.message || 'Notification envoyée à Fahardine'}`);
                        } else {
                            setActionResult(`❌ ${data.error || 'Erreur lors de l\'envoi à Fahardine'}`);
                        }
                    } catch (error) {
                        setActionResult(`❌ Erreur de connexion: ${error instanceof Error ? error.message : String(error)}`);
                    }
                    break;

                case 'refresh':
                    await notificationState.refresh();
                    setActionResult('✅ État des notifications rafraîchi');
                    break;

                case 'show-prompt':
                    showNotificationPrompt();
                    setActionResult('✅ Demande d\'affichage du prompt');
                    break;

                case 'force-reset':
                    // Réinitialisation complète
                    localStorage.removeItem('notification-status');
                    localStorage.removeItem('notification-preference');
                    localStorage.removeItem('lastPromptTime');
                    sessionStorage.removeItem('notification-prompt-dismissed');
                    sessionStorage.removeItem('notification-preference');
                    sessionStorage.removeItem('has-reconnected');

                    // Mettre à jour l'affichage du stockage
                    setStorage({
                        'localStorage.notification-status': null,
                        'sessionStorage.notification-prompt-dismissed': null,
                        'sessionStorage.has-reconnected': null,
                        'localStorage.userId': localStorage.getItem('userId'),
                    });

                    setActionResult('✅ Réinitialisation complète effectuée');

                    // Recharger la page après un court délai
                    setTimeout(() => {
                        window.location.reload();
                    }, 1500);
                    break;

                case 'clear-storage':
                    localStorage.removeItem('notification-status');
                    sessionStorage.removeItem('notification-prompt-dismissed');
                    sessionStorage.removeItem('has-reconnected');
                    setActionResult('✅ Stockage effacé');
                    // Mettre à jour l'affichage du stockage
                    setStorage({
                        'localStorage.notification-status': null,
                        'sessionStorage.notification-prompt-dismissed': null,
                        'sessionStorage.has-reconnected': null,
                        'localStorage.userId': localStorage.getItem('userId'),
                    });
                    break;

                case 'set-reconnected':
                    sessionStorage.setItem('has-reconnected', 'true');
                    setActionResult('✅ Flag de reconnexion activé');
                    setStorage(prev => ({
                        ...prev,
                        'sessionStorage.has-reconnected': 'true'
                    }));
                    break;
            }
        } catch (err: any) {
            setActionResult(`❌ Erreur: ${err.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 p-6 overflow-y-auto">
            <div className="max-w-4xl mx-auto pb-20">
                <div className="mb-6 flex justify-between items-center">
                    <h1 className="text-2xl font-bold">Diagnostic des Notifications Push</h1>
                    <Link href="/" className="text-blue-500 hover:underline">Retour à l'accueil</Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* État des notifications */}
                    <div className="bg-white rounded-lg shadow-md p-6">
                        <h2 className="text-xl font-semibold mb-4">État des notifications</h2>
                        <table className="w-full">
                            <tbody>
                                <tr className="border-b">
                                    <td className="py-2 font-medium">Support</td>
                                    <td className="py-2 text-right">
                                        {isClient
                                            ? (notificationState.isSupported ? '✅ Supporté' : '❌ Non supporté')
                                            : 'Vérification...'}
                                    </td>
                                </tr>
                                <tr className="border-b">
                                    <td className="py-2 font-medium">Permission</td>
                                    <td className="py-2 text-right">
                                        {isClient
                                            ? (notificationState.permission === 'granted' ? '✅ Accordée' :
                                                notificationState.permission === 'denied' ? '❌ Refusée' :
                                                    '⏳ Non demandée')
                                            : 'Vérification...'}
                                    </td>
                                </tr>
                                <tr className="border-b">
                                    <td className="py-2 font-medium">Abonnement</td>
                                    <td className="py-2 text-right">
                                        {isClient
                                            ? (notificationState.isSubscribed ? '✅ Abonné' : '❌ Non abonné')
                                            : 'Vérification...'}
                                    </td>
                                </tr>
                                {notificationState.error && (
                                    <tr className="border-b">
                                        <td className="py-2 font-medium">Erreur</td>
                                        <td className="py-2 text-right text-red-500">
                                            {notificationState.error}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Stockage */}
                    <div className="bg-white rounded-lg shadow-md p-6">
                        <h2 className="text-xl font-semibold mb-4">Stockage</h2>
                        <table className="w-full">
                            <tbody>
                                {Object.entries(storage).map(([key, value]) => (
                                    <tr key={key} className="border-b">
                                        <td className="py-2 font-medium">{key}</td>
                                        <td className="py-2 text-right">
                                            {value ? value : <span className="text-gray-400">null</span>}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Détails de l'abonnement */}
                    <div className="bg-white rounded-lg shadow-md p-6">
                        <h2 className="text-xl font-semibold mb-4">Détails de l'abonnement</h2>
                        {isClient && notificationState.subscription ? (
                            <div className="text-xs font-mono bg-gray-100 p-3 rounded overflow-auto max-h-60">
                                <pre>{JSON.stringify(notificationState.subscription.toJSON(), null, 2)}</pre>
                            </div>
                        ) : (
                            <p className="text-gray-500">Aucun abonnement actif</p>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="bg-white rounded-lg shadow-md p-6">
                        <h2 className="text-xl font-semibold mb-4">Actions</h2>
                        {isClient ? (
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    onClick={() => handleAction('subscribe')}
                                    disabled={isLoading || !notificationState.isSupported}
                                    className="bg-blue-500 text-white py-2 px-3 rounded disabled:opacity-50"
                                >
                                    S'abonner
                                </button>

                                <button
                                    onClick={() => handleAction('test')}
                                    disabled={isLoading || !notificationState.isSubscribed}
                                    className="bg-green-500 text-white py-2 px-3 rounded disabled:opacity-50"
                                >
                                    Test notification
                                </button>

                                <button
                                    onClick={() => handleAction('test-fahardine')}
                                    disabled={isLoading}
                                    className="bg-pink-500 text-white py-2 px-3 rounded disabled:opacity-50"
                                >
                                    Test Fahardine
                                </button>

                                <button
                                    onClick={() => handleAction('refresh')}
                                    disabled={isLoading}
                                    className="bg-purple-500 text-white py-2 px-3 rounded disabled:opacity-50"
                                >
                                    Rafraîchir
                                </button>

                                <button
                                    onClick={() => handleAction('show-prompt')}
                                    disabled={isLoading}
                                    className="bg-yellow-500 text-white py-2 px-3 rounded disabled:opacity-50"
                                >
                                    Afficher prompt
                                </button>

                                <button
                                    onClick={() => handleAction('clear-storage')}
                                    disabled={isLoading}
                                    className="bg-gray-500 text-white py-2 px-3 rounded disabled:opacity-50"
                                >
                                    Effacer stockage
                                </button>

                                <button
                                    onClick={() => handleAction('force-reset')}
                                    disabled={isLoading}
                                    className="bg-red-600 text-white py-2 px-3 rounded disabled:opacity-50"
                                >
                                    Réinitialiser tout
                                </button>

                                <button
                                    onClick={() => handleAction('set-reconnected')}
                                    disabled={isLoading}
                                    className="bg-indigo-500 text-white py-2 px-3 rounded disabled:opacity-50 col-span-2"
                                >
                                    Simuler reconnexion
                                </button>
                            </div>
                        ) : (
                            <p className="text-gray-500">Chargement des actions...</p>
                        )}

                        {isClient && actionResult && (
                            <div className="mt-4 p-3 bg-gray-100 rounded">
                                {actionResult}
                            </div>
                        )}
                    </div>
                </div>

                <div className="mt-6 text-center text-sm text-gray-500">
                    <p>Pour réinitialiser complètement les notifications, effacez le stockage du navigateur et rechargez la page.</p>
                </div>
            </div>
        </div>
    );
}

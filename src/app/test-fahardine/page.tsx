'use client';

import { useState } from 'react';
import { BellIcon, EnvelopeIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';

export default function TestFahardinePage() {
    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
    const [fixResult, setFixResult] = useState<any>(null);

    const sendTestNotification = async () => {
        try {
            setIsLoading(true);
            setResult(null);

            const response = await fetch('/api/notifications/test/fahardine', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            const data = await response.json();

            if (response.ok) {
                setResult({
                    success: true,
                    message: data.message || 'Notification envoyée à Fahardine avec succès!',
                });
            } else {
                setResult({
                    success: false,
                    message: data.error || 'Erreur lors de l\'envoi de la notification',
                });
            }
        } catch (error) {
            setResult({
                success: false,
                message: 'Erreur de connexion au serveur',
            });
        } finally {
            setIsLoading(false);
        }
    };

    const fixFahardineSubscriptions = async () => {
        try {
            setIsLoading(true);
            setFixResult(null);

            const response = await fetch('/api/notifications/fix-fahardine');
            const data = await response.json();

            setFixResult(data);

        } catch (error) {
            setFixResult({
                success: false,
                error: 'Erreur lors de la tentative de réparation'
            });
        } finally {
            setIsLoading(false);
        }
    };

    const runTerminalScript = async () => {
        try {
            setIsLoading(true);
            setResult(null);

            // Cette fonction est simulée car nous ne pouvons pas exécuter directement un script
            // depuis le navigateur. Dans une implémentation réelle, cela appellerait une API
            // qui exécuterait le script côté serveur.

            setResult({
                success: true,
                message: 'Pour exécuter le script terminal, connectez-vous au serveur et exécutez: node scripts/test-push-fahardine.js',
            });

        } catch (error) {
            setResult({
                success: false,
                message: 'Erreur lors de la tentative d\'exécution du script',
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 text-white p-6">
            <div className="max-w-md mx-auto">
                <div className="mb-6">
                    <Link
                        href="/"
                        className="inline-flex items-center text-blue-300 hover:text-blue-100 transition-colors"
                    >
                        <ArrowLeftIcon className="w-4 h-4 mr-2" />
                        Retour à l'accueil
                    </Link>
                </div>

                <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-xl p-6 shadow-xl">
                    <div className="flex items-center mb-6">
                        <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center mr-4">
                            <BellIcon className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold">Test Notifications Fahardine</h1>
                            <p className="text-gray-300 text-sm">Envoyer une notification à l'utilisateur fahardine</p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="bg-black/30 rounded-lg p-4 border border-gray-700">
                            <h2 className="font-medium mb-2 text-purple-300">Option 1: Via l'API Web</h2>
                            <p className="text-sm text-gray-300 mb-4">
                                Envoie une notification push à l'utilisateur Fahardine via l'API REST.
                                Cette méthode fonctionne depuis le navigateur.
                            </p>
                            <button
                                onClick={sendTestNotification}
                                disabled={isLoading}
                                className="w-full bg-purple-600 hover:bg-purple-700 text-white px-4 py-3 rounded-lg shadow-lg transition-colors disabled:opacity-50 flex items-center justify-center space-x-2"
                            >
                                {isLoading ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        <span>Envoi en cours...</span>
                                    </>
                                ) : (
                                    <>
                                        <EnvelopeIcon className="w-5 h-5" />
                                        <span>Envoyer une notification</span>
                                    </>
                                )}
                            </button>
                        </div>

                        <div className="bg-black/30 rounded-lg p-4 border border-gray-700">
                            <h2 className="font-medium mb-2 text-blue-300">Option 2: Via le Terminal</h2>
                            <p className="text-sm text-gray-300 mb-2">
                                Exécutez cette commande dans le terminal du serveur:
                            </p>
                            <div className="bg-gray-900 rounded p-3 font-mono text-xs text-gray-300 mb-4 overflow-x-auto">
                                node scripts/test-push-fahardine.js
                            </div>
                            <p className="text-sm text-gray-400 mb-4">
                                Cette méthode offre plus de détails et de diagnostics.
                            </p>
                            <button
                                onClick={runTerminalScript}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg shadow-lg transition-colors"
                            >
                                <span>Voir les instructions</span>
                            </button>
                        </div>

                        {result && (
                            <div className={`p-4 rounded-lg text-sm ${result.success
                                ? 'bg-green-900/50 border border-green-700 text-green-200'
                                : 'bg-red-900/50 border border-red-700 text-red-200'
                                }`}>
                                <div className="font-medium mb-1">
                                    {result.success ? '✅ Succès' : '❌ Erreur'}
                                </div>
                                <div>{result.message}</div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="mt-6 text-center text-sm text-gray-400">
                    <p>Assurez-vous que l'utilisateur Fahardine existe et a activé les notifications.</p>
                </div>
            </div>
        </div>
    );
}

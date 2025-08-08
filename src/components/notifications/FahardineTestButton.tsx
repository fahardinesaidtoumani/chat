'use client';

import { useState } from 'react';
import { BellIcon } from '@heroicons/react/24/outline';

/**
 * Bouton de test pour envoyer une notification à Fahardine
 * Ce composant est désactivé dans la version principale de l'application
 * et devrait être utilisé uniquement dans la page de diagnostic
 */
export default function FahardineTestButton({ inDiagnosticPage = false }) {
    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

    // Si on n'est pas dans la page de diagnostic, ne pas afficher le bouton
    if (!inDiagnosticPage) {
        return null;
    }

    const handleTestClick = async () => {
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
                    message: data.message || 'Notification envoyée à Fahardine',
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

            // Effacer le message après 5 secondes
            setTimeout(() => {
                setResult(null);
            }, 5000);
        }
    };

    return (
        <div className="fixed top-4 right-4 z-40">
            <button
                onClick={handleTestClick}
                disabled={isLoading}
                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg shadow-lg transition-colors flex items-center space-x-2 disabled:opacity-50"
            >
                {isLoading ? (
                    <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Envoi...</span>
                    </>
                ) : (
                    <>
                        <BellIcon className="w-5 h-5" />
                        <span>Test Notif Fahardine</span>
                    </>
                )}
            </button>

            {result && (
                <div className={`mt-2 p-3 rounded-lg text-sm font-medium shadow-lg 
                    ${result.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {result.message}
                </div>
            )}
        </div>
    );
}

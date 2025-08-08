'use client';

import { useState } from 'react';

export default function TestFahardineButton() {
    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState<string | null>(null);

    const testNotification = async () => {
        try {
            setIsLoading(true);
            setResult('Envoi en cours...');

            const response = await fetch('/api/notifications/test/fahardine');
            const data = await response.json();

            if (response.ok) {
                setResult(`Succès: ${JSON.stringify(data)}`);
            } else {
                setResult(`Erreur: ${JSON.stringify(data)}`);
            }
        } catch (error) {
            console.error('Erreur lors du test:', error);
            setResult(`Erreur: ${error instanceof Error ? error.message : String(error)}`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed bottom-20 right-4 z-50">
            <div className="bg-white rounded-lg shadow-lg p-3 max-w-xs w-full">
                <button
                    onClick={testNotification}
                    disabled={isLoading}
                    className="w-full bg-indigo-500 hover:bg-indigo-600 text-white py-2 px-4 rounded-md font-medium transition-colors disabled:opacity-50"
                >
                    {isLoading ? 'Envoi...' : 'Tester Notif Fahardine'}
                </button>

                {result && (
                    <div className="mt-2 text-xs p-2 bg-gray-100 rounded-md max-h-24 overflow-y-auto">
                        <pre className="whitespace-pre-wrap break-all">{result}</pre>
                    </div>
                )}
            </div>
        </div>
    );
}

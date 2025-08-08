'use client';

import { useState } from 'react';
import { BellIcon } from '@heroicons/react/24/outline';
import { showNotificationPrompt } from './NotificationPrompt';

/**
 * Bouton pour forcer l'affichage de la demande de notifications
 * À utiliser pour le débogage
 */
export default function ForceNotificationButton() {
    const [isVisible, setIsVisible] = useState(true);

    const handleClick = () => {
        console.log("[Debug] Demande d'affichage du prompt de notification");
        showNotificationPrompt();

        // Masquer le bouton pendant quelques secondes
        setIsVisible(false);
        setTimeout(() => setIsVisible(true), 5000);
    };

    if (!isVisible) return null;

    return (
        <div className="fixed bottom-4 left-4 z-40">
            <button
                onClick={handleClick}
                className="group flex items-center space-x-2 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg transition-all"
            >
                <BellIcon className="w-5 h-5" />
                <span>Forcer notification</span>
            </button>
        </div>
    );
}

'use client';

import { useEffect, useState } from 'react';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { showNotificationPrompt } from '@/components/notifications/NotificationPrompt';
import { BellIcon } from '@heroicons/react/24/outline';
import { useAuthStore } from '@/stores/auth';

/**
 * Composant pour proposer les notifications aux utilisateurs non authentifiés
 * Affiche un petit bouton flottant en bas de l'écran
 * (Désactivé - maintenant n'affiche rien pour les utilisateurs non connectés)
 */
export default function GuestNotificationPrompt() {
    const { isSupported, permission, isSubscribed } = usePushNotifications();
    const { isAuthenticated } = useAuthStore();
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        // Vérifier si on doit afficher le bouton
        if (typeof window !== 'undefined') {
            // IMPORTANT: Ne jamais afficher le prompt si l'utilisateur n'est pas connecté
            // Si le navigateur supporte les notifications et que l'utilisateur n'a pas encore décidé
            const shouldShow =
                isAuthenticated && // Vérification de l'authentification
                isSupported &&
                !isSubscribed &&
                permission === 'default' &&
                !localStorage.getItem('notification-status');

            // Afficher après un délai
            const timer = setTimeout(() => {
                setIsVisible(shouldShow);
            }, 3000);

            return () => clearTimeout(timer);
        }
    }, [isSupported, isSubscribed, permission, isAuthenticated]);

    const handleClick = () => {
        showNotificationPrompt();
        setIsVisible(false);
    };

    // Ne jamais afficher si l'utilisateur n'est pas authentifié
    if (!isAuthenticated || !isVisible) return null;

    return (
        <div className="fixed bottom-4 right-4 z-40">
            <button
                onClick={handleClick}
                className="group flex items-center space-x-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-3 rounded-full shadow-lg transition-all"
            >
                <BellIcon className="w-5 h-5" />
                <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-500 ease-in-out">
                    Activer les notifications
                </span>
            </button>
        </div>
    );
}

'use client';

import { useEffect } from 'react';
import { useNotificationManager } from './useNotificationManager';
import { showNotificationPrompt } from '@/components/notifications/NotificationPrompt';

/**
 * Hook pour gérer l'état d'authentification avec les notifications
 * Permet de demander les notifications après l'authentification
 */
export function useAuthWithNotifications(isAuthenticated: boolean) {
    const { permission, isSupported } = useNotificationManager();

    // Utiliser un indicateur pour savoir si l'utilisateur vient de se connecter
    useEffect(() => {
        // Vérifier si l'utilisateur vient de se connecter
        const hasJustLoggedIn = sessionStorage.getItem('just-logged-in') === 'true';

        // Si l'utilisateur vient de se connecter et n'a pas encore de décision
        // sur les notifications, on lui propose d'activer
        if ((isAuthenticated && hasJustLoggedIn && isSupported && permission === 'default') ||
            (isAuthenticated && isSupported && permission === 'default')) {
            // On vérifie si l'utilisateur a déjà été sollicité
            const notificationStatus = localStorage.getItem('notification-status');

            // S'il n'a jamais répondu, on lui demande après un court délai
            if (!notificationStatus) {
                setTimeout(() => {
                    console.log('[Auth] Affichage du prompt de notification après connexion');
                    showNotificationPrompt();
                }, 2000);
            }

            // Réinitialiser l'indicateur de connexion
            sessionStorage.removeItem('just-logged-in');
        }
    }, [isAuthenticated, isSupported, permission]);

    return null;
}

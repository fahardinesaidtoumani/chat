'use client';

/**
 * Utilitaires pour gérer les notifications et le débogage
 */

export function resetNotificationPreferences() {
    if (typeof window !== 'undefined') {
        // Nettoyer localStorage
        localStorage.removeItem('notification-status');
        localStorage.removeItem('notification-preference');
        localStorage.removeItem('lastPromptTime');

        // Nettoyer sessionStorage
        sessionStorage.removeItem('notification-prompt-dismissed');
        sessionStorage.removeItem('notification-preference');
        sessionStorage.removeItem('has-reconnected');

        console.log('[Notification Utils] Préférences de notification réinitialisées');

        return true;
    }
    return false;
}

export function getNotificationDebugInfo() {
    if (typeof window === 'undefined') return null;

    return {
        browserSupport: {
            notification: 'Notification' in window,
            serviceWorker: 'serviceWorker' in navigator,
            pushManager: 'PushManager' in window
        },
        permissions: {
            notification: 'Notification' in window ? Notification.permission : 'non supporté'
        },
        storage: {
            localStorage: {
                notificationStatus: localStorage.getItem('notification-status'),
                notificationPreference: localStorage.getItem('notification-preference'),
                lastPromptTime: localStorage.getItem('lastPromptTime')
            },
            sessionStorage: {
                notificationPromptDismissed: sessionStorage.getItem('notification-prompt-dismissed'),
                notificationPreference: sessionStorage.getItem('notification-preference'),
                hasReconnected: sessionStorage.getItem('has-reconnected')
            }
        }
    };
}

export function forceShowNotificationPrompt() {
    if (typeof window !== 'undefined') {
        // Réinitialiser les flags qui empêchent l'affichage
        sessionStorage.removeItem('notification-prompt-dismissed');
        localStorage.removeItem('notification-status');

        // Déclencher l'événement pour forcer l'affichage
        window.dispatchEvent(new CustomEvent('force-notification-prompt'));

        console.log('[Notification Utils] Événement de forçage du prompt déclenché');

        return true;
    }
    return false;
}

// Fonction globale pour le débogage dans la console
if (typeof window !== 'undefined') {
    (window as any).notificationDebug = {
        reset: resetNotificationPreferences,
        info: getNotificationDebugInfo,
        forceShow: forceShowNotificationPrompt
    };
}

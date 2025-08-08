'use client';

import { useState, useEffect } from 'react';
import { getNotificationManager } from '@/lib/notification-manager';

/**
 * Hook simplifié pour les notifications push
 * Utilise un gestionnaire centralisé pour éviter les instances multiples
 */
export function useNotificationManager() {
    const manager = getNotificationManager();
    const [state, setState] = useState(manager.getState());

    useEffect(() => {
        // S'abonner aux changements d'état
        const unsubscribe = manager.subscribe(setState);

        // Auto-abonnement si les conditions sont remplies
        manager.autoSubscribeIfPermissionGranted();

        return unsubscribe;
    }, [manager]);

    const subscribe = async () => {
        console.log("[useNotificationManager] 🚀 subscribe() appelé");
        try {
            const result = await manager.requestSubscription();
            console.log("[useNotificationManager] 📊 Résultat de requestSubscription:", result);
            return result;
        } catch (error) {
            console.error("[useNotificationManager] ❌ Erreur dans subscribe:", error);
            return false;
        }
    };

    const testNotification = async (): Promise<boolean> => {
        try {
            const response = await fetch('/api/notifications/test', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error('Erreur lors du test de notification');
            }

            console.log('✅ Test de notification envoyé');
            return true;
        } catch (error: any) {
            console.error('Erreur lors du test de notification:', error);
            return false;
        }
    };

    return {
        ...state,
        subscribe,
        testNotification,
        refresh: () => manager.autoSubscribeIfPermissionGranted(),
    };
}

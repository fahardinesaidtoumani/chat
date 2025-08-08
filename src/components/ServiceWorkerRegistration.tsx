'use client'
import { useEffect } from 'react'

export function ServiceWorkerRegistration() {
  useEffect(() => {
    // DÉSACTIVER COMPLÈTEMENT EN DEV
    if (process.env.NODE_ENV === 'development') {
      console.log('[SW] Mode développement - Service Worker désactivé');
      return;
    }

    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      const registerSW = async () => {
        try {
          const registration = await navigator.serviceWorker.register('/sw.js', {
            scope: '/',
            updateViaCache: 'none'
          });
          console.log('[SW] Service Worker enregistré:', registration);
        } catch (error) {
          console.error('[SW] Échec de l\'enregistrement:', error);
        }
      };

      window.addEventListener('load', registerSW);
    }
  }, [])

  return null
}
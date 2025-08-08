// Service Worker pour les notifications push
const CACHE_NAME = 'chat-dev-v1';

self.addEventListener('install', (event) => {
  console.log('[SW] Install');
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('[SW] Activate');
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // En développement, ne pas cacher les requêtes
  return;
});

// Gestionnaire pour les notifications push
self.addEventListener('push', (event) => {
  console.log('[SW] Push event received');

  let notificationData = {
    title: 'Nouveau message',
    body: 'Vous avez reçu un nouveau message',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-32x32.png',
    tag: 'chat-message',
    requireInteraction: false,
    data: {
      url: '/',
      timestamp: Date.now()
    }
  };

  // Essayer de parser les données du payload
  if (event.data) {
    try {
      const payload = event.data.json();
      console.log('[SW] Payload reçu:', payload);

      // Utiliser les données du payload si disponibles
      notificationData = {
        ...notificationData,
        ...payload,
        data: {
          ...notificationData.data,
          ...(payload.data || {})
        }
      };
    } catch (error) {
      console.error('[SW] Erreur parsing payload:', error);
      // Essayer de lire comme texte
      try {
        const textData = event.data.text();
        console.log('[SW] Payload texte:', textData);
        notificationData.body = textData;
      } catch (textError) {
        console.error('[SW] Erreur lecture texte:', textError);
      }
    }
  }

  console.log('[SW] Affichage notification:', notificationData);

  // Afficher la notification
  const promiseChain = self.registration.showNotification(
    notificationData.title,
    {
      body: notificationData.body,
      icon: notificationData.icon,
      badge: notificationData.badge,
      tag: notificationData.tag,
      requireInteraction: notificationData.requireInteraction,
      data: notificationData.data,
      actions: notificationData.actions || []
    }
  );

  event.waitUntil(promiseChain);
});

// Gestionnaire pour les clics sur notification
self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notification click:', event.notification.tag);

  event.notification.close();

  // Ouvrir/focaliser l'application
  event.waitUntil(
    clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    }).then((clientList) => {
      // Si une fenêtre est déjà ouverte, la focaliser
      for (const client of clientList) {
        if (client.url.includes(self.location.origin)) {
          return client.focus();
        }
      }

      // Sinon, ouvrir une nouvelle fenêtre
      return clients.openWindow('/');
    })
  );
});

// Gestionnaire pour la fermeture de notification
self.addEventListener('notificationclose', (event) => {
  console.log('[SW] Notification fermée:', event.notification.tag);
});

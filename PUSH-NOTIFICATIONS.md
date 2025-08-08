# 📱 Guide des Notifications Push - Chat FhrCreate

## Vue d'ensemble

Le système de notifications push permet d'envoyer des notifications aux utilisateurs non connectés lorsqu'ils reçoivent de nouveaux messages. Le système utilise les Web Push Notifications avec la technologie VAPID.

## Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Client Web    │    │   Serveur Node   │    │ Service Push    │
│                 │    │                  │    │ (Browser)       │
├─────────────────┤    ├──────────────────┤    ├─────────────────┤
│ • Demande       │◄──►│ • Socket.io      │◄──►│ • FCM/WebPush   │
│   permission    │    │ • Gestion msg    │    │ • Notifications │
│ • S'abonne      │    │ • Push API       │    │   système       │
│ • Service       │    │ • Base données   │    │                 │
│   Worker        │    │                  │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## Configuration

### 1. Clés VAPID

Les clés VAPID sont nécessaires pour l'authentification des notifications push :

```bash
# Générer les clés
node scripts/generate-vapid-keys.js

# Ou utiliser l'API de développement
curl http://localhost:3010/api/notifications/generate-keys
```

Ajouter les clés dans `.env.local` :
```bash
NEXT_PUBLIC_VAPID_PUBLIC_KEY=votre_clé_publique
VAPID_PRIVATE_KEY=votre_clé_privée
VAPID_SUBJECT=mailto:votre-email@domaine.com
PUSH_NOTIFICATIONS_ENABLED=true
```

### 2. Base de données

Le modèle `PushSubscription` stocke les abonnements :

```prisma
model PushSubscription {
  id        String   @id @default(cuid())
  createdAt DateTime @default(now())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  endpoint  String
  p256dh    String
  auth      String
  isActive  Boolean  @default(true)
  
  @@unique([userId, endpoint])
}
```

## Fonctionnalités

### Côté Client

#### Hook `usePushNotifications`
```typescript
const {
  isSupported,        // Support du navigateur
  permission,         // État de la permission
  isSubscribed,       // État de l'abonnement
  isLoading,          // Chargement en cours
  error,              // Erreur éventuelle
  subscribe,          // S'abonner
  unsubscribe,        // Se désabonner
  testNotification    // Tester une notification
} = usePushNotifications();
```

#### Composant `NotificationSettings`
Interface utilisateur complète pour :
- Demander la permission
- S'abonner/se désabonner
- Tester les notifications
- Afficher l'état du système

### Côté Serveur

#### Service de notifications
```typescript
// Envoyer une notification à un utilisateur
await sendPushNotificationToUser(userId, {
  title: 'Nouveau message',
  body: 'Contenu du message...',
  icon: '/icons/icon-192x192.png',
  data: { conversationId, messageId }
});

// Envoyer automatiquement pour un nouveau message
await sendMessageNotification(messageData, connectedUsers);
```

#### API Routes
- `POST /api/notifications/subscribe` - S'abonner
- `POST /api/notifications/unsubscribe` - Se désabonner  
- `POST /api/notifications/test` - Tester une notification
- `GET /api/notifications/generate-keys` - Générer des clés (dev uniquement)

## Intégration avec Socket.io

Le système détecte automatiquement les utilisateurs connectés via Socket.io et n'envoie des notifications push qu'aux utilisateurs hors ligne :

```javascript
// Dans server.js
socket.on('message:send', async (content, conversationId) => {
  // ... créer le message ...
  
  // Envoyer des notifications aux utilisateurs hors ligne
  const connectedUsers = pushNotifications.getConnectedUsers(io);
  await pushNotifications.sendMessageNotification(message, connectedUsers);
});
```

## Service Worker

Le Service Worker (`public/sw.js`) gère :
- La réception des notifications push
- L'affichage des notifications
- Les actions sur les notifications (voir, répondre)
- La gestion des clics sur notifications

```javascript
// Gestion des notifications push
self.addEventListener('push', (event) => {
  const data = event.data.json();
  return self.registration.showNotification(data.title, {
    body: data.body,
    icon: data.icon,
    badge: data.badge,
    tag: data.tag,
    data: data.data,
    actions: data.actions
  });
});

// Gestion des clics
self.addEventListener('notificationclick', (event) => {
  if (event.action === 'view') {
    // Ouvrir l'application
    clients.openWindow(`/?conversation=${conversationId}`);
  }
});
```

## Tests et Debugging

### Page de test
Accéder à `/test-notifications` pour :
- Vérifier la configuration
- Tester les notifications
- Diagnostiquer les problèmes
- Voir les informations système

### Script de test serveur
```bash
# Tester les notifications depuis le serveur
node scripts/test-notifications.js [userId]
```

### Console de développement
```javascript
// Vérifier le support
console.log('Support:', 'serviceWorker' in navigator && 'PushManager' in window);

// Vérifier l'abonnement
navigator.serviceWorker.ready.then(registration => {
  return registration.pushManager.getSubscription();
}).then(subscription => {
  console.log('Abonnement:', subscription);
});
```

## Dépannage

### Problèmes courants

1. **"Clés VAPID manquantes"**
   - Vérifiez que les variables d'environnement sont définies
   - Redémarrez le serveur après modification

2. **"Permission refusée"**
   - L'utilisateur doit accorder la permission manuellement
   - Vérifiez les paramètres du navigateur

3. **"Service Worker non prêt"**
   - Vérifiez que le SW est enregistré dans `layout.tsx`
   - Rechargez la page

4. **"Notifications non reçues"**
   - Vérifiez que l'utilisateur est bien hors ligne
   - Consultez les logs du serveur
   - Testez avec l'API de test

### Logs utiles
```bash
# Logs du serveur
✅ Configuration VAPID initialisée
📨 Notifications envoyées pour le message [id]
🗑️ Abonnement push désactivé pour [userId]

# Console navigateur
[SW] Notification push reçue
[SW] Clic sur notification: view
```

## Sécurité

### Bonnes pratiques
- Gardez la clé privée VAPID secrète
- Validez les données d'abonnement côté serveur
- Limitez la fréquence des notifications
- Respectez les préférences utilisateur

### Protection contre le spam
- Vérification de l'authentification utilisateur
- Limitation du nombre de notifications par utilisateur
- Filtrage des utilisateurs connectés

## Performance

### Optimisations
- Regroupement des notifications par conversation
- Désactivation automatique des abonnements invalides
- Gestion asynchrone des envois
- Cache des utilisateurs connectés

### Métriques
- Taux de livraison des notifications
- Taux d'interaction (clics)
- Abonnements actifs vs inactifs

## Compatibilité

### Navigateurs supportés
- Chrome/Edge 50+
- Firefox 46+
- Safari 16+ (macOS 13+, iOS 16.4+)
- Opera 39+

### Limitations
- Nécessite HTTPS en production
- Dépend des services push du navigateur
- Peut être bloqué par les paramètres utilisateur

## Déploiement

### Variables d'environnement production
```bash
NEXT_PUBLIC_VAPID_PUBLIC_KEY=votre_clé_publique
VAPID_PRIVATE_KEY=votre_clé_privée
VAPID_SUBJECT=mailto:contact@votre-domaine.com
PUSH_NOTIFICATIONS_ENABLED=true
```

### Vérifications pré-déploiement
- [ ] Clés VAPID configurées
- [ ] Service Worker accessible
- [ ] HTTPS activé
- [ ] Tests passants
- [ ] Logs de notifications fonctionnels

## Support et maintenance

### Monitoring
- Surveiller les erreurs de push dans les logs
- Vérifier les taux de livraison
- Nettoyer les abonnements inactifs

### Mise à jour
- Incrémenter la version du Service Worker
- Tester sur tous les navigateurs cibles
- Migrer les abonnements si nécessaire

---

📚 **Ressources supplémentaires :**
- [MDN Web Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API)
- [Web Push Protocol](https://tools.ietf.org/html/draft-ietf-webpush-protocol)
- [VAPID Specification](https://tools.ietf.org/html/draft-thomson-webpush-vapid)

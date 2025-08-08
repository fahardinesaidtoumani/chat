# 🔧 Correction du problème des notifications push

## Problème identifié

L'erreur `use maximum of 32 characters from the URL or filename-safe Base64 characters set` était causée par des tags de notification trop longs dans le fichier `src/lib/push-notifications-server.js`.

### Cause racine
- Les IDs de conversation sont très longs (ex: `cmdxkzfhi0004jfasrdru79t2`)
- Le tag était généré comme `message-${conversationId}` sans limitation
- Cela dépassait largement la limite de 32 caractères imposée par web-push

## Solution implémentée

### 1. Ajout de la fonction `generateSafeTag`
```javascript
function generateSafeTag(prefix, id) {
    const maxLength = 32;
    const separator = '-';
    const prefixWithSeparator = prefix + separator;

    if (prefixWithSeparator.length >= maxLength) {
        return prefix.substring(0, maxLength);
    }

    const remainingLength = maxLength - prefixWithSeparator.length;
    const shortId = id.length > remainingLength ? id.slice(-remainingLength) : id;

    return prefixWithSeparator + shortId;
}
```

### 2. Utilisation dans `sendMessageNotification`
- Remplacement de `tag: message-${conversationId}` par `tag: generateSafeTag('msg', conversationId)`
- Ajout de logging pour tracer la génération des tags

### 3. Amélioration de la gestion d'erreurs
- Vérification de la longueur du tag avant envoi
- Raccourcissement automatique si nécessaire
- Logging détaillé des erreurs de tag
- Génération de topics sécurisés pour web-push

## Résultats des tests

✅ Tous les tags générés respectent maintenant la limite de 32 caractères :
- `msg-cmdxkzfhi0004jfasrdru79t2` (29 caractères)
- `msg-conv123` (11 caractères)
- `msg-cmdxkqq4g0000jfas9j0m5dke` (29 caractères)

## Fichiers modifiés

1. **`src/lib/push-notifications-server.js`**
   - Ajout de la fonction `generateSafeTag`
   - Utilisation dans `sendMessageNotification`
   - Amélioration de la gestion d'erreurs dans `sendPushNotificationToUser`

## Vérification

Le problème devrait maintenant être résolu. Les notifications push devraient fonctionner correctement lors de l'envoi de messages, sans l'erreur de limitation de caractères.

## Prochaines étapes

1. Tester l'envoi de messages pour vérifier que les notifications arrivent
2. Surveiller les logs pour confirmer l'absence d'erreurs de tag
3. Vérifier que les notifications s'affichent correctement côté client 
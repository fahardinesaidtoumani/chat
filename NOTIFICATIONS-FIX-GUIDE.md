# Résolution des Problèmes d'Abonnements Multiples aux Notifications Push

## Problème identifié

L'application souffrait de **plusieurs appels d'abonnement redondants** aux notifications push, causant :
- Des logs multiples dans la console
- Des tentatives d'abonnement répétées
- Une expérience utilisateur dégradée
- Des enregistrements potentiellement dupliqués en base de données

## Causes principales

1. **Instances multiples du hook** : `usePushNotifications` était appelé dans plusieurs composants
2. **React StrictMode** : Exécution double des effets en mode développement
3. **Race conditions** : Auto-abonnement déclenché avant initialisation complète
4. **Vérifications insuffisantes** : Pas de contrôle d'abonnement existant avant tentative

## Solutions implémentées

### 1. Gestionnaire centralisé (`NotificationManager`)

**Fichier** : `src/lib/notification-manager.ts`

- **Pattern Singleton** : Une seule instance du gestionnaire pour toute l'application
- **État centralisé** : Tous les composants partagent le même état
- **Déduplication** : Évite les appels multiples automatiquement

```typescript
// Avant : Multiple instances
const notifications1 = usePushNotifications(); // Dans ChatLayout
const notifications2 = usePushNotifications(); // Dans NotificationPrompt

// Après : Instance unique
const manager = getNotificationManager(); // Partout
```

### 2. Hook simplifié (`useNotificationManager`)

**Fichier** : `src/hooks/useNotificationManager.ts`

- **Wrapper léger** autour du gestionnaire centralisé
- **API cohérente** avec l'ancien hook
- **Gestion automatique** des abonnements et listeners

### 3. Améliorations côté serveur

**Fichier** : `src/lib/push-notifications.ts`

- **Vérification d'existence** avant création d'abonnement
- **Mise à jour intelligente** des clés si nécessaires
- **Logs améliorés** pour le debugging

```typescript
// Nouvelle logique : vérifier avant créer
const existingSubscription = await prisma.pushSubscription.findUnique({
    where: { userId_endpoint: { userId, endpoint } }
});

if (existingSubscription && existingSubscription.isActive) {
    console.log("Abonnement déjà existant et actif");
    return true; // Pas besoin de recréer
}
```

### 4. Amélioration de l'ancien hook

**Fichier** : `src/hooks/usePushNotifications.ts`

- **Flag d'initialisation** pour éviter les appels multiples
- **Vérification d'abonnement existant** avant tentative
- **Contrôle du state isLoading** pour éviter les race conditions

## Fichiers modifiés

### Nouveaux fichiers
- `src/lib/notification-manager.ts` - Gestionnaire centralisé
- `src/hooks/useNotificationManager.ts` - Hook simplifié
- `src/app/api/notifications/subscriptions/route.ts` - API de diagnostic
- `scripts/cleanup-notifications.js` - Script de nettoyage

### Fichiers mis à jour
- `src/hooks/usePushNotifications.ts` - Améliorations et protection
- `src/lib/push-notifications.ts` - Vérifications serveur
- `src/components/notifications/NotificationPrompt.tsx` - Utilise nouveau hook
- `src/hooks/useAuthWithNotifications.ts` - Utilise nouveau hook
- `src/app/notification-diagnostic/page.tsx` - Page de diagnostic améliorée

## Utilisation recommandée

### Pour les nouveaux composants
```typescript
import { useNotificationManager } from '@/hooks/useNotificationManager';

export function MonComposant() {
    const { isSupported, isSubscribed, subscribe } = useNotificationManager();
    
    // Utilisation normale...
}
```

### Migration des composants existants
```typescript
// Avant
import { usePushNotifications } from '@/hooks/usePushNotifications';

// Après
import { useNotificationManager } from '@/hooks/useNotificationManager';
```

## Scripts utilitaires

### Nettoyage des données de test
```bash
# Nettoyage général
node scripts/cleanup-notifications.js

# Réinitialiser un utilisateur spécifique
node scripts/cleanup-notifications.js reset-user <userId>
```

### Page de diagnostic
- **URL** : `/notification-diagnostic`
- **Fonctions** : Test, diagnostic, reset, debugging

## Tests de validation

### Vérifications à effectuer
1. **Un seul appel d'abonnement** par session utilisateur
2. **Pas de logs multiples** "Support des notifications"
3. **État cohérent** entre composants
4. **Base de données propre** sans doublons

### Diagnostic en cas de problème
1. Ouvrir `/notification-diagnostic`
2. Vérifier l'état des notifications
3. Utiliser "Reset complet" si nécessaire
4. Consulter les logs serveur pour `[SavePush]`

## Notes importantes

- **Compatibilité** : L'ancien hook `usePushNotifications` fonctionne toujours
- **Migration progressive** : Peut être faite composant par composant
- **Développement** : Moins de logs en double en mode dev
- **Production** : Comportement plus prévisible

## Monitoring

Pour surveiller les améliorations :
```bash
# Logs serveur à surveiller
grep "SavePush" logs/
grep "Abonnement déjà existant" logs/

# Console client à surveiller
# Devrait voir moins de logs "[Push Debug] Support des notifications"
```

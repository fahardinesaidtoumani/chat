# 🔧 Correction des Notifications Push VAPID

## Problème identifié

Les notifications push ne fonctionnaient pas dans les pods Kubernetes car :
1. Les clés VAPID étaient configurées avec des valeurs factices dans le secret Kubernetes
2. La clé privée VAPID n'était pas au bon format Base64 URL-safe
3. La variable `VAPID_SUBJECT` était manquante

## Corrections apportées

### 1. Mise à jour du Secret Kubernetes (`secret-fixed.yaml`)

**Avant :**
```yaml
VAPID_PUBLIC_KEY: "REDACTED_IN_GIT_HISTORYSTORY"  # Valeur factice
VAPID_PRIVATE_KEY: "REDACTED_IN_GIT_HISTORYSTORY"  # Valeur factice
```

**Après :**
```yaml
VAPID_PUBLIC_KEY: "REDACTED_IN_GIT_HISTORYSTORY"
VAPID_PRIVATE_KEY: "REDACTED_IN_GIT_HISTORYSTORY"
VAPID_SUBJECT: "bWFpbHRvOmZzYWlkdG91bWFuaUBnbWFpbC5jb20="
```

**Note :** La clé privée VAPID doit être en format Base64 standard (avec padding `=`) pour Kubernetes, pas en format Base64 URL-safe.
```

### 2. Ajout de la clé publique côté client (`configmap.yaml`)

```yaml
NEXT_PUBLIC_VAPID_PUBLIC_KEY: "REDACTED_IN_GIT_HISTORYSTORY"
```

### 3. Mise à jour du déploiement (`deployment-simple.yaml`)

Ajout des variables d'environnement manquantes :
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (depuis ConfigMap)
- `VAPID_SUBJECT` (depuis Secret)

## Variables d'environnement VAPID

| Variable | Source | Description |
|----------|--------|-------------|
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | ConfigMap | Clé publique pour le client |
| `VAPID_PRIVATE_KEY` | Secret | Clé privée pour le serveur |
| `VAPID_EMAIL` | Secret | Email de contact VAPID |
| `VAPID_SUBJECT` | Secret | Sujet VAPID (mailto:...) |

## Application des corrections

### Option 1 : Script automatique
```bash
./k8s/apply-vapid-fix.sh
```

### Option 2 : Application manuelle
```bash
# 1. Appliquer le ConfigMap
kubectl apply -f k8s/configmap.yaml

# 2. Appliquer le Secret
kubectl apply -f k8s/secret-fixed.yaml

# 3. Redémarrer le déploiement
kubectl rollout restart deployment/chat-v2 -n chat-v2

# 4. Vérifier le statut
kubectl rollout status deployment/chat-v2 -n chat-v2
```

## Test des corrections

```bash
./k8s/test-notifications.sh
```

## Vérification

1. **Vérifier les variables d'environnement :**
   ```bash
   kubectl exec -n chat-v2 <pod-name> -- env | grep -i vapid
   ```

2. **Vérifier les logs :**
   ```bash
   kubectl logs -n chat-v2 -l app=chat-v2 | grep -i vapid
   ```

3. **Tester dans le navigateur :**
   - Aller sur la page de test des notifications
   - Activer les notifications
   - Vérifier que l'abonnement se crée sans erreur

## Clés VAPID utilisées

- **Public Key :** `BCCIJtbWSskvDl1uA75ISeN2I6fvt-iT5ukko7xiTD2UcURN56I0WZG0PoNdRaJAC_DlAUY2JMj3BBgEKhIBnBs`
- **Private Key :** `lY9mtMtCVns9eOVwQTlLLIrbdTakN0xE0T1fPcU_gWk`
- **Subject :** `mailto:fsaidtoumani@gmail.com`

## Notes importantes

- Les clés VAPID sont maintenant correctement configurées
- La variable `NEXT_PUBLIC_VAPID_PUBLIC_KEY` est accessible côté client
- La variable `VAPID_SUBJECT` a été ajoutée pour la configuration web-push
- Le déploiement doit être redémarré pour prendre en compte les nouvelles variables

## Dépannage

Si les notifications ne fonctionnent toujours pas :

1. Vérifier que les pods ont redémarré correctement
2. Vérifier les logs pour les erreurs VAPID
3. Tester l'abonnement push côté client
4. Vérifier que le Service Worker est enregistré
5. Vérifier les permissions de notification dans le navigateur

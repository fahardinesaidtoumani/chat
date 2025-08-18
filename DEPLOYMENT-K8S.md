# 🚀 Guide de Déploiement K3s - Chat V2

## 📋 Prérequis

### 1. Cluster K3s configuré
```bash
# Vérifier que K3s est installé et fonctionnel
kubectl cluster-info
kubectl get nodes
```

### 2. Ingress Controller (NGINX)
```bash
# Installer NGINX Ingress Controller
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.8.2/deploy/static/provider/baremetal/deploy.yaml
```

### 3. Cert-Manager (pour les certificats SSL)
```bash
# Installer cert-manager
kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.13.3/cert-manager.yaml

# Créer un ClusterIssuer pour Let's Encrypt
kubectl apply -f - <<EOF
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt-prod
spec:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: fsaid.toumani@gmail.com
    privateKeySecretRef:
      name: letsencrypt-prod
    solvers:
    - http01:
        ingress:
          class: nginx
EOF
```

## 🔐 Configuration des Secrets

### 1. Générer les clés VAPID
```bash
# Installer web-push globalement
npm install -g web-push

# Générer les clés
web-push generate-vapid-keys

# Copier les clés générées
```

### 2. Encoder les secrets en base64
```bash
# Encoder chaque valeur
echo -n "votre_secret_32_caracteres_minimum" | base64
echo -n "votre_vapid_public_key" | base64
echo -n "votre_vapid_private_key" | base64
echo -n "mailto:fsaid.toumani@gmail.com" | base64
```

### 3. Mettre à jour k8s/secret.yaml
```yaml
apiVersion: v1
kind: Secret
metadata:
  name: chat-v2-secrets
  namespace: chat-v2
type: Opaque
data:
  DATABASE_URL: "ZmlsZTovL2FwcC9wcmlzbWEvZGV2LmRi"
  NEXTAUTH_SECRET: "REDACTED_IN_GIT_HISTORYSTORY"
  VAPID_PUBLIC_KEY: "REDACTED_IN_GIT_HISTORYSTORY"
  VAPID_PRIVATE_KEY: "REDACTED_IN_GIT_HISTORYSTORY"
  VAPID_EMAIL: "bWFpbHRvOmZzYWlkLnRvdW1hbmVAZ21haWwuY29t"
```

## 🐳 Build et Push de l'Image Docker

### 1. Se connecter à Docker Hub
```bash
docker login
# Entrer vos identifiants Docker Hub
```

### 2. Build et push de l'image
```bash
# Build et push automatique
./scripts/build-and-push.sh v1.0.0

# Ou manuellement
docker build -t fsaidtoumani/chatv2:latest .
docker push fsaidtoumani/chatv2:latest
```

## 🚀 Déploiement sur K3s

### 1. Déploiement automatique
```bash
# Déployer la dernière version
./scripts/deploy-k8s.sh

# Déployer une version spécifique
./scripts/deploy-k8s.sh v1.0.0
```

### 2. Déploiement manuel
```bash
# Créer le namespace
kubectl apply -f k8s/namespace.yaml

# Appliquer les ressources
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/pvc.yaml
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl apply -f k8s/ingress.yaml
```

## 🔍 Vérification du Déploiement

### 1. Vérifier les pods
```bash
kubectl get pods -n chat-v2
kubectl describe pods -n chat-v2
```

### 2. Vérifier les services
```bash
kubectl get svc -n chat-v2
kubectl describe svc chat-v2-service -n chat-v2
```

### 3. Vérifier l'ingress
```bash
kubectl get ingress -n chat-v2
kubectl describe ingress chat-v2-ingress -n chat-v2
```

### 4. Vérifier les certificats
```bash
kubectl get certificates -n chat-v2
kubectl describe certificate chat-v2-tls -n chat-v2
```

## 📊 Monitoring et Logs

### 1. Logs des pods
```bash
# Logs en temps réel
kubectl logs -f deployment/chat-v2 -n chat-v2

# Logs d'un pod spécifique
kubectl logs -f <pod-name> -n chat-v2
```

### 2. Métriques des ressources
```bash
# Utilisation CPU/Mémoire
kubectl top pods -n chat-v2
kubectl top nodes
```

### 3. État des déploiements
```bash
kubectl rollout status deployment/chat-v2 -n chat-v2
kubectl rollout history deployment/chat-v2 -n chat-v2
```

## 🔧 Maintenance

### 1. Mise à jour de l'application
```bash
# Build et push de la nouvelle version
./scripts/build-and-push.sh v1.1.0

# Déploiement de la nouvelle version
./scripts/deploy-k8s.sh v1.1.0
```

### 2. Rollback en cas de problème
```bash
# Revenir à la version précédente
kubectl rollout undo deployment/chat-v2 -n chat-v2

# Ou spécifier une version
kubectl rollout undo deployment/chat-v2 -n chat-v2 --to-revision=1
```

### 3. Sauvegarde de la base de données
```bash
# Copier la base de données depuis le pod
kubectl cp chat-v2/<pod-name>:/app/prisma/dev.db ./backup/dev.db.backup

# Restaurer la base de données
kubectl cp ./backup/dev.db.backup chat-v2/<pod-name>:/app/prisma/dev.db
```

## 🌐 Configuration DNS et Cloudflare

### 1. Configuration DNS
```bash
# Point A vers l'IP de votre cluster K3s
chatv2.fsaidtoumani.live -> <IP_CLUSTER_K3S>
```

### 2. Configuration Cloudflare
- **SSL/TLS**: Full (strict)
- **Page Rules**: Always Use HTTPS
- **Security**: WAF activé
- **Caching**: Browser Cache TTL = 1 month

### 3. Tunnel Cloudflare (optionnel)
```bash
# Installer cloudflared
wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
sudo dpkg -i cloudflared-linux-amd64.deb

# Authentifier
cloudflared tunnel login

# Créer un tunnel
cloudflared tunnel create chat-v2-tunnel

# Configurer le tunnel
cat > ~/.cloudflared/config.yml <<EOF
tunnel: <TUNNEL_ID>
credentials-file: ~/.cloudflared/<TUNNEL_ID>.json
ingress:
  - hostname: chatv2.fsaidtoumani.live
    service: http://localhost:80
  - service: http_status:404
EOF

# Démarrer le tunnel
cloudflared tunnel run chat-v2-tunnel
```

## 🚨 Troubleshooting

### 1. Pods en état Pending
```bash
# Vérifier les événements
kubectl describe pods -n chat-v2

# Vérifier les ressources disponibles
kubectl describe nodes
```

### 2. Erreurs de certificat SSL
```bash
# Vérifier cert-manager
kubectl get pods -n cert-manager
kubectl logs -n cert-manager deployment/cert-manager

# Vérifier les certificats
kubectl get certificates -n chat-v2
kubectl describe certificate chat-v2-tls -n chat-v2
```

### 3. Problèmes de WebSocket
```bash
# Vérifier la configuration NGINX
kubectl get configmap -n ingress-nginx nginx-configuration -o yaml

# Vérifier les logs NGINX
kubectl logs -n ingress-nginx deployment/ingress-nginx-controller
```

### 4. Base de données corrompue
```bash
# Redémarrer le pod pour recréer la base
kubectl delete pods -n chat-v2 -l app=chat-v2

# Ou restaurer depuis une sauvegarde
kubectl cp ./backup/dev.db.backup chat-v2/<pod-name>:/app/prisma/dev.db
```

## ✅ Checklist de Déploiement

- [ ] Cluster K3s fonctionnel
- [ ] NGINX Ingress Controller installé
- [ ] Cert-Manager installé et configuré
- [ ] Clés VAPID générées
- [ ] Secrets encodés en base64
- [ ] Image Docker buildée et poussée
- [ ] Namespace créé
- [ ] ConfigMap et Secrets appliqués
- [ ] PVC créé
- [ ] Deployment déployé
- [ ] Service créé
- [ ] Ingress configuré
- [ ] Certificat SSL obtenu
- [ ] DNS configuré
- [ ] Application accessible
- [ ] WebAuthn fonctionnel
- [ ] WebSocket connecté
- [ ] Notifications push testées

## 🎯 Performance et Optimisations

### 1. Ressources recommandées
- **CPU**: 500m par pod
- **Mémoire**: 512Mi par pod
- **Replicas**: 2-3 selon la charge

### 2. Monitoring
- **Prometheus + Grafana** pour les métriques
- **Loki** pour les logs centralisés
- **AlertManager** pour les alertes

### 3. Backup automatique
```bash
# CronJob pour sauvegarder la base de données
kubectl apply -f k8s/backup-cronjob.yaml
```

**Votre application Chat V2 est maintenant prête pour la production sur K3s ! 🚀** 

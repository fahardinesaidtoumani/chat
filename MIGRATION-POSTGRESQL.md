# Migration SQLite vers PostgreSQL - Chat V2

## 🎯 Objectif

Migrer l'application Chat V2 de SQLite vers PostgreSQL pour résoudre les problèmes de synchronisation entre plusieurs pods et permettre une architecture haute disponibilité.

## ❌ Problème avec SQLite

Avec SQLite et plusieurs pods (replicas: 2), chaque pod avait sa propre base de données locale, causant :

- **Incohérences de données** : Messages envoyés sur un pod invisibles depuis l'autre
- **Perte de données** : Crash d'un worker = perte des messages récents
- **Problèmes de load balancing** : Utilisateurs voyaient des états différents selon le pod
- **Pas de redondance** : Aucune sauvegarde automatique

## ✅ Solution PostgreSQL

PostgreSQL centralise les données et permet :

- **Cohérence garantie** : Tous les pods accèdent à la même base
- **Haute disponibilité** : Réplication et sauvegardes automatiques
- **Scalabilité** : Ajout de pods sans problème de synchronisation
- **Performances** : Optimisations avancées pour les requêtes concurrentes

## 🚀 Processus de Migration

### Étape 1 : Préparation locale

```bash
# 1. Sauvegarde et migration des données localement
./scripts/migrate-sqlite-to-postgresql.sh
```

Ce script :
- ✅ Sauvegarde la base SQLite actuelle
- ✅ Exporte toutes les données en JSON
- ✅ Démarre PostgreSQL temporairement 
- ✅ Met à jour le schéma Prisma
- ✅ Génère les nouvelles migrations
- ✅ Importe les données dans PostgreSQL
- ✅ Vérifie l'intégrité des données

### Étape 2 : Build de la nouvelle image Docker

```bash
# 2. Builder l'image v1.1.0 avec PostgreSQL
docker build -t fsaidtoumani/chatv2:v1.1.0 .
docker push fsaidtoumani/chatv2:v1.1.0
```

### Étape 3 : Déploiement sur K3s

```bash
# 3. Déploiement avec PostgreSQL sur le cluster
./scripts/deploy-postgresql-migration.sh
```

Ce script :
- ✅ Sauvegarde les données SQLite des pods existants
- ✅ Déploie PostgreSQL avec stockage persistant NFS
- ✅ Met à jour l'application vers v1.1.0
- ✅ Applique les migrations PostgreSQL
- ✅ Scale à 2 replicas
- ✅ Vérifie le bon fonctionnement

## 📊 Configuration PostgreSQL

### Stockage Persistant
- **Volume** : 5Gi sur NFS (`/mnt/hdd/k3s-storage/postgres`)
- **Retention** : Politique `Retain` pour éviter les pertes
- **Backup** : Sauvegarde automatique via NFS

### Sécurité
- **Credentials** : Stockés dans Kubernetes Secrets
- **Réseau** : ClusterIP, accessible uniquement depuis les pods
- **Utilisateur** : `postgres` avec base `chatv2`

### Performance
- **Ressources** : 256Mi-512Mi RAM, 250m-500m CPU
- **Connexions** : Pool de connexions Prisma optimisé
- **Index** : Générés automatiquement par Prisma

## 🔧 Variables d'Environnement

Mise à jour automatique dans les Secrets Kubernetes :

```yaml
DATABASE_URL: "postgresql://postgres:password123@postgres-service:5432/chatv2"
```

## 🧪 Tests et Vérification

### Tests Automatiques
1. **Connectivité PostgreSQL** : `pg_isready`
2. **Migrations** : `prisma migrate deploy`
3. **Données** : Comptage et vérification des tables
4. **Application** : Health checks sur `/api/health`

### Tests Manuels
```bash
# Accès PostgreSQL
kubectl exec -it deployment/postgres -n chat-v2 -- psql -U postgres -d chatv2

# Vérifier les données
\dt  # Lister les tables
SELECT COUNT(*) FROM users;
SELECT COUNT(*) FROM messages;

# Logs application
kubectl logs -f deployment/chat-v2 -n chat-v2
```

## 📋 Checklist de Migration

### Avant Migration
- [ ] Sauvegarder SQLite actuel
- [ ] Vérifier l'espace disque NFS
- [ ] Tester la connectivité cluster K3s
- [ ] Builder l'image v1.1.0

### Pendant Migration
- [ ] Exporter données SQLite
- [ ] Déployer PostgreSQL
- [ ] Migrer le schéma
- [ ] Importer les données
- [ ] Vérifier l'intégrité

### Après Migration
- [ ] Tester les fonctionnalités utilisateur
- [ ] Vérifier les performances
- [ ] Confirmer la synchronisation entre pods
- [ ] Surveiller les logs d'erreur
- [ ] Configurer les sauvegardes

## 🔄 Rollback (si nécessaire)

En cas de problème, rollback possible :

```bash
# 1. Restaurer l'ancienne version
kubectl patch deployment chat-v2 -n chat-v2 -p '{"spec":{"template":{"spec":{"containers":[{"name":"chat-v2","image":"fsaidtoumani/chatv2:v1.0.5"}]}}}}'

# 2. Restaurer le schéma SQLite
cp backups/TIMESTAMP/schema.prisma.backup prisma/schema.prisma
cp backups/TIMESTAMP/dev.db.backup prisma/dev.db

# 3. Nettoyer PostgreSQL (optionnel)
kubectl delete -f k8s/postgresql.yaml
```

## 📈 Avantages Post-Migration

### Technique
- ✅ **Multi-pods sans problème** : Load balancing fonctionnel
- ✅ **Consistance des données** : Plus de messages perdus
- ✅ **Haute disponibilité** : Résilience aux crashs
- ✅ **Performances** : Requêtes optimisées
- ✅ **Backup automatique** : Via stockage NFS

### Utilisateur
- ✅ **Expérience cohérente** : Même état sur tous les pods
- ✅ **Pas de perte de messages** : Données centralisées
- ✅ **Meilleure performance** : Requêtes plus rapides
- ✅ **Fiabilité** : Système plus stable

## 🎉 Résultat Final

Votre application Chat V2 est maintenant :
- **Scalable** : Peut gérer N pods sans problème
- **Fiable** : Plus de perte de données
- **Performante** : PostgreSQL optimisé pour les charges concurrentes
- **Maintenable** : Architecture claire et documentée

**Version** : v1.0.5 → v1.1.0 (PostgreSQL)
**Pods** : 2 replicas opérationnels
**Base** : PostgreSQL centralisée
**Stockage** : 5Gi persistant sur NFS

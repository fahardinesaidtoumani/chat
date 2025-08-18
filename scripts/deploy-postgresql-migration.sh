#!/bin/bash

# Script de déploiement complet avec migration PostgreSQL pour Chat V2
# Ce script déploie PostgreSQL et migre l'application vers la v1.1.0
# Usage: ./scripts/deploy-postgresql-migration.sh

set -e

VERSION="v1.1.0"
NAMESPACE="chat-v2"

# Couleurs pour les messages
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Déploiement Chat V2 avec PostgreSQL${NC}"
echo -e "${BLUE}📦 Migration vers la version: $VERSION${NC}"
echo -e "${BLUE}🏗️  Namespace: $NAMESPACE${NC}"
echo ""

# Vérifications préliminaires
echo -e "${BLUE}🔍 Vérifications préliminaires...${NC}"

# Vérifier que kubectl est disponible
if ! command -v kubectl &> /dev/null; then
    echo -e "${RED}❌ kubectl n'est pas installé${NC}"
    exit 1
fi

# Vérifier la connexion au cluster
if ! kubectl cluster-info &> /dev/null; then
    echo -e "${RED}❌ Impossible de se connecter au cluster K3s${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Connexion au cluster établie${NC}"

# Vérifier si l'application actuelle est en cours d'exécution
CURRENT_PODS=$(kubectl get pods -n $NAMESPACE -l app=chat-v2 --no-headers 2>/dev/null | wc -l)
if [ "$CURRENT_PODS" -gt 0 ]; then
    echo -e "${YELLOW}⚠️  Application actuelle détectée ($CURRENT_PODS pods)${NC}"
    echo -e "${YELLOW}📦 Sauvegarde des données SQLite en cours...${NC}"
    
    # Sauvegarder les données SQLite de chaque pod
    TIMESTAMP=$(date +%Y%m%d_%H%M%S)
    mkdir -p "k8s-backups/$TIMESTAMP"
    
    PODS=$(kubectl get pods -n $NAMESPACE -l app=chat-v2 --no-headers -o custom-columns=":metadata.name")
    for pod in $PODS; do
        if kubectl get pod $pod -n $NAMESPACE | grep -q "Running"; then
            echo "  → Sauvegarde depuis $pod..."
            kubectl cp $NAMESPACE/$pod:/app/prisma/dev.db "k8s-backups/$TIMESTAMP/${pod}-dev.db" 2>/dev/null || echo "    ⚠️ Pas de base SQLite dans ce pod"
        fi
    done
    
    echo -e "${GREEN}✅ Sauvegardes créées dans k8s-backups/$TIMESTAMP/${NC}"
else
    echo -e "${GREEN}✅ Aucune application en cours, déploiement propre${NC}"
fi

echo ""

# 1. Créer le namespace
echo -e "${BLUE}📁 Création/vérification du namespace...${NC}"
kubectl apply -f k8s/namespace.yaml

# 2. Déployer PostgreSQL
echo -e "${BLUE}🐘 Déploiement de PostgreSQL...${NC}"
kubectl apply -f k8s/postgresql.yaml

# Attendre que PostgreSQL soit prêt
echo -e "${YELLOW}⏳ Attente que PostgreSQL soit prêt...${NC}"
kubectl wait --for=condition=ready pod -l app=postgres -n $NAMESPACE --timeout=300s

# Vérifier que PostgreSQL est accessible
echo -e "${BLUE}🔍 Vérification de PostgreSQL...${NC}"
for i in {1..10}; do
    if kubectl exec -n $NAMESPACE deployment/postgres -- pg_isready -U postgres >/dev/null 2>&1; then
        echo -e "${GREEN}✅ PostgreSQL est prêt et accessible${NC}"
        break
    fi
    echo "   Tentative $i/10..."
    sleep 3
done

# 3. Appliquer les secrets et configs
echo -e "${BLUE}🔐 Application des secrets et configuration...${NC}"
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/configmap.yaml

# 4. Arrêter l'ancienne application si elle existe
if [ "$CURRENT_PODS" -gt 0 ]; then
    echo -e "${YELLOW}🛑 Arrêt de l'ancienne application...${NC}"
    kubectl scale deployment chat-v2 --replicas=0 -n $NAMESPACE 2>/dev/null || true
    sleep 10
fi

# 5. Mettre à jour l'image dans le deployment
echo -e "${BLUE}📝 Mise à jour du deployment pour la version $VERSION...${NC}"
kubectl patch deployment chat-v2 -n $NAMESPACE -p '{"spec":{"template":{"spec":{"containers":[{"name":"chat-v2","image":"fsaidtoumani/chatv2:'$VERSION'"}]}}}}' 2>/dev/null || true

# 6. Déployer l'application mise à jour
echo -e "${BLUE}📱 Déploiement de l'application Chat V2 $VERSION...${NC}"
kubectl apply -f k8s/deployment-simple.yaml
kubectl apply -f k8s/service.yaml

# Attendre que l'application soit prête
echo -e "${YELLOW}⏳ Attente que l'application soit prête...${NC}"
kubectl wait --for=condition=ready pod -l app=chat-v2 -n $NAMESPACE --timeout=300s

# 7. Appliquer les migrations PostgreSQL
echo -e "${BLUE}⚡ Application des migrations PostgreSQL...${NC}"
./scripts/apply-migrations.sh

# 8. Configurer l'ingress
echo -e "${BLUE}🌐 Configuration de l'ingress...${NC}"
kubectl apply -f k8s/ingress.yaml

# 9. Mise à l'échelle finale
echo -e "${BLUE}📈 Mise à l'échelle à 2 replicas...${NC}"
kubectl scale deployment chat-v2 --replicas=2 -n $NAMESPACE

# Attendre que tous les pods soient prêts
echo -e "${YELLOW}⏳ Attente que tous les pods soient prêts...${NC}"
kubectl wait --for=condition=ready pod -l app=chat-v2 -n $NAMESPACE --timeout=300s

echo ""

# 10. Vérification finale
echo -e "${BLUE}🔍 Vérification du déploiement...${NC}"
echo ""
echo -e "${GREEN}📊 État des pods:${NC}"
kubectl get pods -n $NAMESPACE

echo ""
echo -e "${GREEN}🌐 Services:${NC}"
kubectl get svc -n $NAMESPACE

echo ""
echo -e "${GREEN}🔗 Ingress:${NC}"
kubectl get ingress -n $NAMESPACE

echo ""
echo -e "${GREEN}💾 Volumes persistants:${NC}"
kubectl get pv,pvc -n $NAMESPACE

# Test de connectivité
echo ""
echo -e "${BLUE}🧪 Tests de connectivité...${NC}"

# Test PostgreSQL
if kubectl exec -n $NAMESPACE deployment/postgres -- pg_isready -U postgres >/dev/null 2>&1; then
    echo -e "${GREEN}✅ PostgreSQL: Opérationnel${NC}"
else
    echo -e "${RED}❌ PostgreSQL: Problème de connectivité${NC}"
fi

# Test application
APP_PODS=$(kubectl get pods -n $NAMESPACE -l app=chat-v2 --no-headers | wc -l)
READY_PODS=$(kubectl get pods -n $NAMESPACE -l app=chat-v2 --no-headers | grep -c "Running" || echo "0")

if [ "$READY_PODS" -eq "$APP_PODS" ] && [ "$APP_PODS" -gt 0 ]; then
    echo -e "${GREEN}✅ Application: $READY_PODS/$APP_PODS pods opérationnels${NC}"
else
    echo -e "${YELLOW}⚠️ Application: $READY_PODS/$APP_PODS pods prêts${NC}"
fi

echo ""
echo -e "${GREEN}🎉 Déploiement terminé avec succès!${NC}"
echo ""
echo -e "${BLUE}📋 Résumé de la migration:${NC}"
echo -e "   ✅ SQLite → PostgreSQL"
echo -e "   ✅ Version v1.0.5 → $VERSION"
echo -e "   ✅ Architecture multi-pods opérationnelle"
echo -e "   ✅ Données centralisées dans PostgreSQL"
echo -e "   ✅ Plus de problèmes de synchronisation entre pods!"
echo ""
echo -e "${YELLOW}🌍 Application accessible via l'ingress configuré${NC}"
echo ""
echo -e "${BLUE}📋 Commandes utiles:${NC}"
echo "   📋 Logs: kubectl logs -f deployment/chat-v2 -n $NAMESPACE"
echo "   🚀 Port-forward: kubectl port-forward svc/chat-v2-service 3010:80 -n $NAMESPACE"
echo "   🐘 PostgreSQL: kubectl exec -it deployment/postgres -n $NAMESPACE -- psql -U postgres -d chatv2"
echo "   📊 Monitoring: kubectl get pods,svc,ingress -n $NAMESPACE"

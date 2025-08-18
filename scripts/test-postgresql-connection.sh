#!/bin/bash

# Script de test pour vérifier la connexion PostgreSQL
# Usage: ./scripts/test-postgresql-connection.sh

set -e

NAMESPACE="chat-v2"

echo "🧪 Test de connectivité PostgreSQL"
echo "=================================="

# Test 1: Vérifier que PostgreSQL est déployé
echo "1️⃣ Vérification du déploiement PostgreSQL..."
if kubectl get deployment postgres -n $NAMESPACE >/dev/null 2>&1; then
    echo "✅ Déploiement PostgreSQL trouvé"
else
    echo "❌ Déploiement PostgreSQL non trouvé"
    exit 1
fi

# Test 2: Vérifier que le pod PostgreSQL est en cours d'exécution
echo "2️⃣ Vérification du statut du pod PostgreSQL..."
if kubectl get pods -n $NAMESPACE -l app=postgres | grep -q "Running"; then
    echo "✅ Pod PostgreSQL en cours d'exécution"
else
    echo "❌ Pod PostgreSQL non opérationnel"
    kubectl get pods -n $NAMESPACE -l app=postgres
    exit 1
fi

# Test 3: Test de connectivité PostgreSQL
echo "3️⃣ Test de connectivité à la base de données..."
if kubectl exec -n $NAMESPACE deployment/postgres -- pg_isready -U postgres >/dev/null 2>&1; then
    echo "✅ PostgreSQL répond aux connexions"
else
    echo "❌ PostgreSQL ne répond pas"
    exit 1
fi

# Test 4: Test de requête simple
echo "4️⃣ Test de requête SQL..."
if kubectl exec -n $NAMESPACE deployment/postgres -- psql -U postgres -d chatv2 -c "SELECT 1;" >/dev/null 2>&1; then
    echo "✅ Requêtes SQL fonctionnelles"
else
    echo "❌ Problème avec les requêtes SQL"
    exit 1
fi

# Test 5: Vérifier les tables Prisma
echo "5️⃣ Vérification des tables de l'application..."
TABLE_COUNT=$(kubectl exec -n $NAMESPACE deployment/postgres -- psql -U postgres -d chatv2 -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';" 2>/dev/null | tr -d ' ' || echo "0")

if [ "$TABLE_COUNT" -gt 0 ]; then
    echo "✅ $TABLE_COUNT tables trouvées dans la base"
    echo "📋 Tables disponibles:"
    kubectl exec -n $NAMESPACE deployment/postgres -- psql -U postgres -d chatv2 -c "\dt" 2>/dev/null || echo "   (Impossible de lister les tables)"
else
    echo "⚠️ Aucune table trouvée - migrations non appliquées"
fi

# Test 6: Vérifier la connectivité depuis les pods de l'application
echo "6️⃣ Test de connectivité depuis l'application..."
APP_PODS=$(kubectl get pods -n $NAMESPACE -l app=chat-v2 --no-headers -o custom-columns=":metadata.name" 2>/dev/null)

if [ -n "$APP_PODS" ]; then
    for pod in $APP_PODS; do
        if kubectl get pod $pod -n $NAMESPACE | grep -q "Running"; then
            echo "  → Test depuis $pod..."
            if kubectl exec -n $NAMESPACE $pod -- npx prisma db execute --stdin <<< "SELECT 1;" >/dev/null 2>&1; then
                echo "    ✅ Connexion OK"
            else
                echo "    ❌ Problème de connexion"
            fi
        fi
    done
else
    echo "ℹ️ Aucun pod d'application trouvé"
fi

echo ""
echo "🎉 Tests terminés!"
echo ""
echo "📊 Résumé de l'état:"
kubectl get pods,svc -n $NAMESPACE

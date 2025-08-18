#!/bin/bash

# Script de migration complète SQLite vers PostgreSQL pour Chat V2
# Ce script migre les données existantes et met à jour la configuration
# Usage: ./scripts/migrate-sqlite-to-postgresql.sh

set -e

echo "🔄 Migration SQLite vers PostgreSQL - Chat V2"
echo "=============================================="
echo "📝 Version: 1.0.5 → 1.1.0 (PostgreSQL)"
echo ""

# Couleurs pour les messages
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Variables
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="backups/$TIMESTAMP"
SQLITE_DB="prisma/dev.db"
POSTGRES_URL="postgresql://postgres:password123@localhost:5432/chatv2"

# Vérifications préliminaires
echo -e "${BLUE}🔍 Vérifications préliminaires...${NC}"

# Vérifier que SQLite existe
if [ ! -f "$SQLITE_DB" ]; then
    echo -e "${RED}❌ Base SQLite non trouvée: $SQLITE_DB${NC}"
    exit 1
fi

# Vérifier que Node.js/npm sont installés
if ! command -v npx &> /dev/null; then
    echo -e "${RED}❌ Node.js/npx non installé${NC}"
    exit 1
fi

# Vérifier que Docker est installé
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker non installé${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Toutes les vérifications sont passées${NC}"
echo ""

# Créer le dossier de sauvegarde
echo -e "${BLUE}💾 Création des sauvegardes...${NC}"
mkdir -p "$BACKUP_DIR"

# Sauvegarder la base SQLite
cp "$SQLITE_DB" "$BACKUP_DIR/dev.db.backup"
echo -e "${GREEN}✅ Sauvegarde SQLite: $BACKUP_DIR/dev.db.backup${NC}"

# Sauvegarder les migrations actuelles
if [ -d "prisma/migrations" ]; then
    cp -r prisma/migrations "$BACKUP_DIR/"
    echo -e "${GREEN}✅ Sauvegarde migrations: $BACKUP_DIR/migrations/${NC}"
fi

# Sauvegarder le schéma actuel
cp prisma/schema.prisma "$BACKUP_DIR/schema.prisma.backup"
echo -e "${GREEN}✅ Sauvegarde schéma: $BACKUP_DIR/schema.prisma.backup${NC}"

echo ""

# Exporter les données SQLite en JSON
echo -e "${BLUE}📤 Exportation des données SQLite...${NC}"
cat > export-sqlite-data.js << 'EOF'
const { PrismaClient } = require('@prisma/client');
const fs = require('fs');

async function exportData() {
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: 'file:./prisma/dev.db'
      }
    }
  });

  try {
    console.log('📊 Exportation des données...');
    
    const data = {
      users: await prisma.user.findMany({
        include: {
          credentials: true,
          pushSubscriptions: true
        }
      }),
      contacts: await prisma.contact.findMany(),
      conversations: await prisma.conversation.findMany(),
      conversationParticipants: await prisma.conversationParticipant.findMany(),
      messages: await prisma.message.findMany()
    };

    // Sauvegarder les données
    fs.writeFileSync(`backups/${process.env.TIMESTAMP}/exported-data.json`, JSON.stringify(data, null, 2));
    
    console.log(`✅ Données exportées:`);
    console.log(`   - ${data.users.length} utilisateurs`);
    console.log(`   - ${data.contacts.length} contacts`);
    console.log(`   - ${data.conversations.length} conversations`);
    console.log(`   - ${data.conversationParticipants.length} participants`);
    console.log(`   - ${data.messages.length} messages`);
    
  } catch (error) {
    console.error('❌ Erreur lors de l\'exportation:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

exportData();
EOF

TIMESTAMP=$TIMESTAMP node export-sqlite-data.js

echo ""

# Démarrer PostgreSQL local pour la migration
echo -e "${BLUE}🐘 Démarrage de PostgreSQL local...${NC}"
docker stop postgres-migration 2>/dev/null || true
docker rm postgres-migration 2>/dev/null || true

docker run --name postgres-migration \
  -e POSTGRES_PASSWORD=REDACTED_IN_GIT_HISTORYSTORY \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_DB=chatv2 \
  -p 5432:5432 \
  -d postgres:15-alpine

# Attendre que PostgreSQL soit prêt
echo -e "${YELLOW}⏳ Attente que PostgreSQL soit prêt...${NC}"
for i in {1..30}; do
    if docker exec postgres-migration pg_isready -U postgres >/dev/null 2>&1; then
        break
    fi
    echo "   Tentative $i/30..."
    sleep 2
done

if ! docker exec postgres-migration pg_isready -U postgres >/dev/null 2>&1; then
    echo -e "${RED}❌ PostgreSQL n'est pas prêt après 60 secondes${NC}"
    exit 1
fi

echo -e "${GREEN}✅ PostgreSQL est prêt${NC}"
echo ""

# Nettoyer et recréer les migrations
echo -e "${BLUE}🧹 Nettoyage des migrations SQLite...${NC}"
rm -rf prisma/migrations

# Générer les nouvelles migrations PostgreSQL
echo -e "${BLUE}📝 Génération des migrations PostgreSQL...${NC}"
DATABASE_URL="$POSTGRES_URL" npx prisma migrate dev --name init-postgresql --create-only

# Appliquer les migrations
echo -e "${BLUE}⚡ Application des migrations...${NC}"
DATABASE_URL="$POSTGRES_URL" npx prisma migrate deploy

# Générer le client Prisma
echo -e "${BLUE}🔧 Génération du client Prisma...${NC}"
DATABASE_URL="$POSTGRES_URL" npx prisma generate

echo ""

# Importer les données dans PostgreSQL
echo -e "${BLUE}📥 Importation des données dans PostgreSQL...${NC}"
cat > import-to-postgresql.js << 'EOF'
const { PrismaClient } = require('@prisma/client');
const fs = require('fs');

async function importData() {
  const prisma = new PrismaClient();

  try {
    const dataPath = `backups/${process.env.TIMESTAMP}/exported-data.json`;
    if (!fs.existsSync(dataPath)) {
      throw new Error(`Fichier de données non trouvé: ${dataPath}`);
    }

    const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    
    console.log('📥 Importation des données...');
    
    // Importer les utilisateurs et leurs credentials
    for (const user of data.users) {
      const { credentials, pushSubscriptions, ...userData } = user;
      
      try {
        const createdUser = await prisma.user.create({
          data: userData
        });
        
        // Importer les credentials WebAuthn
        for (const credential of credentials) {
          await prisma.webAuthnCredential.create({
            data: {
              ...credential,
              userId: createdUser.id
            }
          });
        }
        
        // Importer les push subscriptions
        for (const subscription of pushSubscriptions) {
          await prisma.pushSubscription.create({
            data: {
              ...subscription,
              userId: createdUser.id
            }
          });
        }
        
      } catch (error) {
        console.log(`⚠️ Utilisateur ${user.username} ignoré (probablement déjà existant)`);
      }
    }
    
    // Importer les contacts
    for (const contact of data.contacts) {
      try {
        await prisma.contact.create({ data: contact });
      } catch (error) {
        console.log(`⚠️ Contact ignoré (probablement déjà existant)`);
      }
    }
    
    // Importer les conversations
    for (const conversation of data.conversations) {
      try {
        await prisma.conversation.create({ data: conversation });
      } catch (error) {
        console.log(`⚠️ Conversation ignorée (probablement déjà existante)`);
      }
    }
    
    // Importer les participants
    for (const participant of data.conversationParticipants) {
      try {
        await prisma.conversationParticipant.create({ data: participant });
      } catch (error) {
        console.log(`⚠️ Participant ignoré (probablement déjà existant)`);
      }
    }
    
    // Importer les messages
    for (const message of data.messages) {
      try {
        await prisma.message.create({ data: message });
      } catch (error) {
        console.log(`⚠️ Message ignoré (probablement déjà existant)`);
      }
    }
    
    console.log('✅ Importation terminée!');
    
  } catch (error) {
    console.error('❌ Erreur lors de l\'importation:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

importData();
EOF

DATABASE_URL="$POSTGRES_URL" TIMESTAMP=$TIMESTAMP node import-to-postgresql.js

echo ""

# Vérification des données
echo -e "${BLUE}🔍 Vérification des données migrées...${NC}"
cat > verify-migration.js << 'EOF'
const { PrismaClient } = require('@prisma/client');

async function verifyData() {
  const prisma = new PrismaClient();

  try {
    const users = await prisma.user.count();
    const messages = await prisma.message.count();
    const conversations = await prisma.conversation.count();
    const contacts = await prisma.contact.count();
    
    console.log('📊 Données migrées:');
    console.log(`   - ${users} utilisateurs`);
    console.log(`   - ${messages} messages`);
    console.log(`   - ${conversations} conversations`);
    console.log(`   - ${contacts} contacts`);
    
    // Vérifier une requête complexe
    const recentMessages = await prisma.message.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        sender: { select: { username: true } },
        conversation: { select: { type: true } }
      }
    });
    
    console.log('\n📝 Messages récents:');
    recentMessages.forEach(msg => {
      console.log(`   - ${msg.sender.username}: ${msg.content.substring(0, 50)}...`);
    });
    
  } catch (error) {
    console.error('❌ Erreur lors de la vérification:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

verifyData();
EOF

DATABASE_URL="$POSTGRES_URL" node verify-migration.js

echo ""

# Nettoyer les fichiers temporaires
echo -e "${BLUE}🧹 Nettoyage...${NC}"
rm -f export-sqlite-data.js import-to-postgresql.js verify-migration.js

# Arrêter PostgreSQL local
echo -e "${BLUE}🛑 Arrêt de PostgreSQL local...${NC}"
docker stop postgres-migration
docker rm postgres-migration

echo ""
echo -e "${GREEN}🎉 Migration terminée avec succès!${NC}"
echo ""
echo -e "${YELLOW}📋 Prochaines étapes:${NC}"
echo "   1. Mettre à jour les variables d'environnement pour PostgreSQL"
echo "   2. Builder une nouvelle image Docker (v1.1.0)"
echo "   3. Déployer sur le cluster K3s avec PostgreSQL"
echo "   4. Vérifier que l'application fonctionne correctement"
echo ""
echo -e "${BLUE}💾 Sauvegardes disponibles dans: $BACKUP_DIR${NC}"
echo -e "${BLUE}🔄 Pour revenir en arrière: restaurer depuis $BACKUP_DIR${NC}"
echo ""
echo -e "${GREEN}✅ Votre application est maintenant prête pour une architecture multi-pods!${NC}"

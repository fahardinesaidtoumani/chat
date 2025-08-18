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

#!/usr/bin/env node

const webpush = require('web-push');
const fs = require('fs');
const path = require('path');

/**
 * Script pour générer les clés VAPID nécessaires aux notifications push
 * À exécuter une seule fois lors de la configuration initiale
 */

function generateVapidKeys() {
    console.log('🔑 Génération des clés VAPID...');

    const vapidKeys = webpush.generateVAPIDKeys();

    console.log('\n📋 Clés VAPID générées :');
    console.log('=======================');
    console.log(`Public Key: ${vapidKeys.publicKey}`);
    console.log(`Private Key: ${vapidKeys.privateKey}`);

    // Créer le fichier .env.local avec les clés
    const envContent = `# Clés VAPID pour les notifications push
NEXT_PUBLIC_VAPID_PUBLIC_KEY=${vapidKeys.publicKey}
VAPID_PRIVATE_KEY=${vapidKeys.privateKey}
VAPID_SUBJECT=mailto:your-email@example.com

# Configuration push notifications
PUSH_NOTIFICATIONS_ENABLED=true
`;

    const envPath = path.join(__dirname, '..', '.env.local');

    try {
        // Vérifier si le fichier existe déjà
        if (fs.existsSync(envPath)) {
            const existingContent = fs.readFileSync(envPath, 'utf8');

            // Si les clés VAPID existent déjà, demander confirmation
            if (existingContent.includes('VAPID_PUBLIC_KEY') || existingContent.includes('VAPID_PRIVATE_KEY')) {
                console.log('\n⚠️  Les clés VAPID existent déjà dans .env.local');
                console.log('Sauvegarde dans vapid-keys-backup.txt');

                fs.writeFileSync(
                    path.join(__dirname, '..', 'vapid-keys-backup.txt'),
                    `# Nouvelles clés VAPID générées le ${new Date().toISOString()}\n${envContent}`
                );

                return;
            }

            // Ajouter les clés au fichier existant
            fs.appendFileSync(envPath, '\n' + envContent);
            console.log('\n✅ Clés VAPID ajoutées à .env.local existant');
        } else {
            // Créer un nouveau fichier .env.local
            fs.writeFileSync(envPath, envContent);
            console.log('\n✅ Fichier .env.local créé avec les clés VAPID');
        }

        console.log('\n📝 Instructions :');
        console.log('1. Modifiez VAPID_SUBJECT avec votre email dans .env.local');
        console.log('2. Redémarrez votre serveur de développement');
        console.log('3. Les clés sont maintenant prêtes pour les notifications push');

        // Sauvegarder aussi dans un fichier séparé pour référence
        const backupContent = `# Clés VAPID générées le ${new Date().toISOString()}
# Public Key (à utiliser côté client)
${vapidKeys.publicKey}

# Private Key (à garder secret côté serveur)
${vapidKeys.privateKey}

# Configuration web-push
webpush.setVapidDetails(
  'mailto:your-email@example.com',
  '${vapidKeys.publicKey}',
  '${vapidKeys.privateKey}'
);
`;

        fs.writeFileSync(
            path.join(__dirname, '..', 'vapid-keys.txt'),
            backupContent
        );

        console.log('4. Sauvegarde des clés créée dans vapid-keys.txt');

    } catch (error) {
        console.error('\n❌ Erreur lors de la création du fichier .env.local:', error.message);

        // En cas d'erreur, afficher les clés pour copie manuelle
        console.log('\n📋 Copiez manuellement ces clés dans votre .env.local :');
        console.log(envContent);
    }
}

// Vérifier si web-push est installé
try {
    require('web-push');
    generateVapidKeys();
} catch (error) {
    console.error('❌ Le package web-push n\'est pas installé.');
    console.error('Exécutez : npm install web-push');
    process.exit(1);
}

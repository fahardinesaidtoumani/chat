#!/usr/bin/env node

/**
 * Script pour nettoyer les données de test des notifications
 * et réinitialiser l'état des abonnements
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function cleanupNotificationData() {
    try {
        console.log('🧹 Nettoyage des données de notifications...');

        // Désactiver tous les abonnements push existants
        const deactivatedSubscriptions = await prisma.pushSubscription.updateMany({
            where: {
                isActive: true,
            },
            data: {
                isActive: false,
            },
        });

        console.log(`📱 ${deactivatedSubscriptions.count} abonnements push désactivés`);

        // Supprimer les anciens abonnements inactifs (optionnel)
        const deletedOldSubscriptions = await prisma.pushSubscription.deleteMany({
            where: {
                isActive: false,
                createdAt: {
                    lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Plus de 7 jours
                },
            },
        });

        console.log(`🗑️ ${deletedOldSubscriptions.count} anciens abonnements supprimés`);

        console.log('✅ Nettoyage terminé');

        // Afficher les stats finales
        const activeSubscriptions = await prisma.pushSubscription.count({
            where: { isActive: true },
        });

        const totalSubscriptions = await prisma.pushSubscription.count();

        console.log(`📊 Statistiques finales:`);
        console.log(`   - Abonnements actifs: ${activeSubscriptions}`);
        console.log(`   - Total abonnements: ${totalSubscriptions}`);

    } catch (error) {
        console.error('❌ Erreur lors du nettoyage:', error);
    } finally {
        await prisma.$disconnect();
    }
}

async function resetUserNotificationStatus(userId) {
    try {
        console.log(`🔄 Réinitialisation des notifications pour l'utilisateur: ${userId}`);

        // Désactiver tous les abonnements de cet utilisateur
        const result = await prisma.pushSubscription.updateMany({
            where: {
                userId,
                isActive: true,
            },
            data: {
                isActive: false,
            },
        });

        console.log(`📱 ${result.count} abonnements désactivés pour l'utilisateur ${userId}`);
        console.log('✅ Réinitialisation terminée');

    } catch (error) {
        console.error('❌ Erreur lors de la réinitialisation:', error);
    } finally {
        await prisma.$disconnect();
    }
}

// Vérifier les arguments de ligne de commande
const args = process.argv.slice(2);

if (args.length === 0) {
    // Nettoyage général
    cleanupNotificationData();
} else if (args[0] === 'reset-user' && args[1]) {
    // Réinitialisation pour un utilisateur spécifique
    resetUserNotificationStatus(args[1]);
} else {
    console.log('Usage:');
    console.log('  node cleanup-notifications.js                 # Nettoyage général');
    console.log('  node cleanup-notifications.js reset-user <userId>  # Réinitialiser un utilisateur');
    process.exit(1);
}

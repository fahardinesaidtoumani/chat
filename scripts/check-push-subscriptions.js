#!/usr/bin/env node

/**
 * Script pour vérifier les abonnements push en base de données
 * Usage: node scripts/check-push-subscriptions.js
 */

const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function checkPushSubscriptions() {
    try {
        console.log('🔍 Vérification des abonnements push...\n')

        // Récupérer tous les utilisateurs avec leurs abonnements
        const users = await prisma.user.findMany({
            include: {
                pushSubscriptions: {
                    where: {
                        isActive: true
                    }
                }
            }
        })

        console.log(`📊 Nombre total d'utilisateurs: ${users.length}`)

        // Statistiques
        let totalActiveSubscriptions = 0
        let usersWithSubscriptions = 0

        users.forEach(user => {
            const activeSubscriptions = user.pushSubscriptions.length
            totalActiveSubscriptions += activeSubscriptions

            if (activeSubscriptions > 0) {
                usersWithSubscriptions++
                console.log(`\n👤 ${user.username} (@${user.shortId})`)
                console.log(`   ✅ ${activeSubscriptions} abonnement(s) actif(s)`)

                user.pushSubscriptions.forEach((sub, index) => {
                    console.log(`   📱 Abonnement ${index + 1}:`)
                    console.log(`      - ID: ${sub.id}`)
                    console.log(`      - Endpoint: ${sub.endpoint.substring(0, 50)}...`)
                    console.log(`      - Créé le: ${sub.createdAt.toLocaleDateString('fr-FR')}`)
                })
            }
        })

        console.log('\n' + '='.repeat(50))
        console.log('📈 RÉSUMÉ')
        console.log('='.repeat(50))
        console.log(`👥 Utilisateurs avec notifications: ${usersWithSubscriptions}/${users.length}`)
        console.log(`📱 Total abonnements actifs: ${totalActiveSubscriptions}`)
        console.log(`📊 Taux d'adoption: ${users.length > 0 ? Math.round((usersWithSubscriptions / users.length) * 100) : 0}%`)

        if (totalActiveSubscriptions === 0) {
            console.log('\n⚠️  Aucun abonnement push trouvé!')
            console.log('💡 Conseils de dépannage:')
            console.log('   1. Vérifiez que les utilisateurs sont bien connectés')
            console.log('   2. Testez l\'activation des notifications dans l\'interface')
            console.log('   3. Consultez les logs du navigateur (F12)')
        }

    } catch (error) {
        console.error('❌ Erreur lors de la vérification:', error)
    } finally {
        await prisma.$disconnect()
    }
}

// Fonction pour tester l'envoi d'une notification
async function testNotificationForUser(userId) {
    try {
        console.log(`\n🧪 Test de notification pour l'utilisateur: ${userId}`)

        // Importer la fonction de test (doit être fait dynamiquement)
        const { testPushNotification } = require('../src/lib/push-notifications.ts')

        const success = await testPushNotification(userId)

        if (success) {
            console.log('✅ Notification de test envoyée avec succès!')
        } else {
            console.log('❌ Échec de l\'envoi de la notification de test')
        }
    } catch (error) {
        console.error('❌ Erreur lors du test:', error.message)
    }
}

// Script principal
async function main() {
    const args = process.argv.slice(2)

    if (args[0] === 'test' && args[1]) {
        await testNotificationForUser(args[1])
    } else {
        await checkPushSubscriptions()
    }
}

main().catch(console.error)

const webpush = require('web-push');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

/**
 * Service de notifications push pour Node.js (serveur Socket.io)
 */

// Configuration VAPID
const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
const vapidSubject = process.env.VAPID_SUBJECT || 'mailto:admin@chatapp.com';

if (vapidPublicKey && vapidPrivateKey) {
    webpush.setVapidDetails(
        vapidSubject,
        vapidPublicKey,
        vapidPrivateKey
    );
    console.log('✅ Configuration VAPID initialisée');
} else {
    console.warn('⚠️ Clés VAPID manquantes - notifications push désactivées');
}

/**
 * Génère un tag sûr pour les notifications (max 32 caractères)
 */
function generateSafeTag(prefix, id) {
    const maxLength = 32;
    const separator = '-';
    const prefixWithSeparator = prefix + separator;

    if (prefixWithSeparator.length >= maxLength) {
        // Si le préfixe est trop long, le raccourcir
        return prefix.substring(0, maxLength);
    }

    const remainingLength = maxLength - prefixWithSeparator.length;
    const shortId = id.length > remainingLength ? id.slice(-remainingLength) : id;

    return prefixWithSeparator + shortId;
}

/**
 * Envoie une notification push à un utilisateur spécifique
 */
async function sendPushNotificationToUser(userId, payload) {
    try {
        if (!vapidPublicKey || !vapidPrivateKey) {
            console.log('Notifications push désactivées (clés VAPID manquantes)');
            return false;
        }

        // Récupérer tous les abonnements actifs de l'utilisateur
        const subscriptions = await prisma.pushSubscription.findMany({
            where: {
                userId,
                isActive: true,
            },
        });

        if (subscriptions.length === 0) {
            console.log(`Aucun abonnement push actif pour l'utilisateur ${userId}`);
            return false;
        }

        const pushPromises = subscriptions.map(async (subscription) => {
            const pushSubscription = {
                endpoint: subscription.endpoint,
                keys: {
                    p256dh: subscription.p256dh,
                    auth: subscription.auth,
                },
            };

            try {
                // Vérifier que le tag respecte la limite de 32 caractères
                if (payload.tag && payload.tag.length > 32) {
                    console.warn(`⚠️ Tag trop long (${payload.tag.length} chars): ${payload.tag}`);
                    // Raccourcir le tag en gardant les 32 premiers caractères
                    payload.tag = payload.tag.substring(0, 32);
                    console.log(`✂️ Tag raccourci à: ${payload.tag}`);
                }

                // Générer un topic sûr pour web-push (doit être plus court que le tag)
                const safeTopic = payload.tag ? generateSafeTag('t', payload.tag) : 'general';

                console.log(`🔥 NOUVEAU CODE ACTIF 🔥 - Topic généré: "${safeTopic}" (${safeTopic.length} caractères) pour tag: "${payload.tag}"`);

                await webpush.sendNotification(
                    pushSubscription,
                    JSON.stringify(payload),
                    {
                        TTL: 60 * 60 * 24, // 24 heures
                        urgency: 'normal',
                        topic: safeTopic,
                    }
                );

                console.log(`✅ Notification push envoyée à ${userId}`);
                return true;
            } catch (error) {
                console.error(`❌ Erreur notification push pour ${userId}:`, error.message);

                // Logging plus détaillé pour certaines erreurs spécifiques
                if (error.message && error.message.includes('32 characters')) {
                    console.error(`🏷️ Erreur de tag: "${payload.tag}" (${payload.tag?.length || 0} caractères)`);
                }

                // Si l'abonnement est invalide, le désactiver
                if (error.statusCode === 410 || error.statusCode === 404) {
                    await prisma.pushSubscription.update({
                        where: { id: subscription.id },
                        data: { isActive: false },
                    });
                    console.log(`🗑️ Abonnement push désactivé pour ${userId} (erreur ${error.statusCode})`);
                }

                return false;
            }
        });

        const results = await Promise.allSettled(pushPromises);
        const successCount = results.filter(result =>
            result.status === 'fulfilled' && result.value === true
        ).length;

        return successCount > 0;

    } catch (error) {
        console.error('Erreur lors de l\'envoi de notification push:', error);
        return false;
    }
}

/**
 * Envoie une notification pour un nouveau message
 */
async function sendMessageNotification(messageData, connectedUsers = new Set()) {
    const {
        id: messageId,
        content: messageText,
        conversationId,
        senderId,
        sender
    } = messageData;

    try {
        console.log(`📨 [NOTIF] Traitement notification pour message ${messageId}`);
        console.log(`📨 [NOTIF] Conversation: ${conversationId}`);
        console.log(`📨 [NOTIF] Expéditeur: ${senderId} (${sender?.username || 'unknown'})`);
        console.log(`📨 [NOTIF] Utilisateurs connectés: ${connectedUsers.size}`);

        // Récupérer les participants de la conversation (sauf l'expéditeur)
        const conversation = await prisma.conversation.findUnique({
            where: { id: conversationId },
            include: {
                participants: {
                    where: {
                        userId: { not: senderId }
                    },
                    include: {
                        user: {
                            include: {
                                pushSubscriptions: {
                                    where: { isActive: true }
                                }
                            }
                        }
                    }
                }
            },
        });

        if (!conversation) {
            console.error(`❌ [NOTIF] Conversation ${conversationId} non trouvée`);
            return;
        }

        console.log(`📨 [NOTIF] Participants (sauf expéditeur): ${conversation.participants.length}`);

        // Debug: afficher tous les participants
        conversation.participants.forEach(participant => {
            const isConnected = connectedUsers.has(participant.userId);
            const hasPush = participant.user.pushSubscriptions.length > 0;
            console.log(`📨 [NOTIF] - ${participant.user.username} (${participant.userId}): connecté=${isConnected}, push=${hasPush} (${participant.user.pushSubscriptions.length} abonnements)`);
        });

        // Filtrer les utilisateurs hors ligne qui ont des abonnements push
        const offlineParticipants = conversation.participants.filter(
            participant =>
                participant.user.pushSubscriptions.length > 0 &&
                !connectedUsers.has(participant.userId) // Utilisateur non connecté
        );

        console.log(`📨 [NOTIF] Participants hors ligne avec push: ${offlineParticipants.length}`);

        if (offlineParticipants.length === 0) {
            console.log('📨 [NOTIF] Aucun participant hors ligne avec notifications push');
            return;
        }

        // Créer un tag sûr pour la notification (max 32 caractères)
        const notificationTag = generateSafeTag('msg', conversationId);
        
        console.log(`🏷️ Tag de notification généré: "${notificationTag}" (${notificationTag.length} caractères)`);

        // Créer le payload de notification
        const senderName = sender.displayName || sender.username;
        const payload = {
            title: `💬 ${senderName}`,
            body: messageText.length > 100
                ? `${messageText.substring(0, 100)}...`
                : messageText,
            icon: '/icons/icon-192x192.png',
            badge: '/icons/icon-32x32.png',
            tag: notificationTag,
            data: {
                type: 'message',
                conversationId,
                messageId,
                senderId,
                senderName,
                timestamp: new Date().toISOString(),
            },
            actions: [
                {
                    action: 'view',
                    title: '👀 Voir',
                    icon: '/icons/chat-icon.svg'
                },
                {
                    action: 'reply',
                    title: '↩️ Répondre',
                    icon: '/icons/chat-icon.svg'
                }
            ],
            requireInteraction: false,
            silent: false,
        };

        // Envoyer les notifications
        const notificationPromises = offlineParticipants.map(participant =>
            sendPushNotificationToUser(participant.userId, payload)
        );

        await Promise.allSettled(notificationPromises);

        console.log(`📨 Notifications envoyées pour le message ${messageId} à ${offlineParticipants.length} utilisateurs hors ligne`);

    } catch (error) {
        console.error('Erreur lors de l\'envoi des notifications de message:', error);
    }
}

/**
 * Obtient la liste des utilisateurs connectés depuis Socket.io
 */
function getConnectedUsers(io) {
    const connectedUsers = new Set();

    // Parcourir toutes les sockets connectées
    for (const [socketId, socket] of io.sockets.sockets) {
        if (socket.userId) {
            connectedUsers.add(socket.userId);
        }
    }

    return connectedUsers;
}

module.exports = {
    sendPushNotificationToUser,
    sendMessageNotification,
    getConnectedUsers,
};

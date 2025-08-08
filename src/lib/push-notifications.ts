import webpush from 'web-push';
import { prisma } from './prisma';

/**
 * Service de gestion des notifications push
 * Gère l'envoi de notifications aux utilisateurs non connectés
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
}

/**
 * Génère un tag sûr pour les notifications (max 32 caractères)
 */
function generateSafeTag(prefix: string, id: string): string {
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

export interface PushNotificationPayload {
    title: string;
    body: string;
    icon?: string;
    badge?: string;
    image?: string;
    tag?: string;
    data?: any;
    actions?: Array<{
        action: string;
        title: string;
        icon?: string;
    }>;
    requireInteraction?: boolean;
    silent?: boolean;
}

export interface MessageNotificationData {
    conversationId: string;
    messageId: string;
    senderId: string;
    senderName: string;
    messageText: string;
    timestamp: string;
}

/**
 * Envoie une notification push à un utilisateur spécifique
 */
export async function sendPushNotificationToUser(
    userId: string,
    payload: PushNotificationPayload
): Promise<boolean> {
    try {
        // Utiliser l'API sécurisée au lieu de l'appel direct
        try {
            console.log(`🔄 Tentative d'envoi via API safe-push pour ${userId}`);

            const baseUrl = typeof window !== 'undefined'
                ? window.location.origin
                : process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3010';

            const response = await fetch(`${baseUrl}/api/notifications/safe-push`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    userId,
                    payload,
                }),
            });

            const result = await response.json();

            if (result.success) {
                console.log(`✅ Notification push envoyée à ${userId} via API safe-push`);
                return true;
            } else {
                console.error(`❌ Échec de l'envoi via API safe-push pour ${userId}:`, result.error || 'Raison inconnue');
                // Continuer avec l'ancien code
            }
        } catch (apiError) {
            console.error(`❌ Erreur lors de l'appel à l'API safe-push:`, apiError);
            // Continuer avec l'ancien code
        }

        // Fallback à l'ancien code si l'API a échoué
        console.log(`⚠️ Utilisation du fallback pour ${userId}`);

        // Vérifier que le tag respecte la limite de 32 caractères
        if (payload.tag && payload.tag.length > 32) {
            console.warn(`⚠️ Tag trop long (${payload.tag.length} chars): ${payload.tag}`);
            // Raccourcir le tag en gardant les 32 premiers caractères
            payload.tag = payload.tag.substring(0, 32);
            console.log(`✂️ Tag raccourci à: ${payload.tag}`);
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

            // Générer un topic sûr pour web-push (doit être plus court que le tag)
            const safeTopic = payload.tag ? generateSafeTag('t', payload.tag) : 'general';

            console.log(`🔥 NOUVEAU CODE ACTIF 🔥 - Topic généré: "${safeTopic}" (${safeTopic.length} caractères) pour tag: "${payload.tag}"`);

            try {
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
            } catch (error: any) {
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
export async function sendMessageNotification(data: MessageNotificationData): Promise<void> {
    const { conversationId, messageId, senderId, senderName, messageText, timestamp } = data;

    console.log(`🔥 SENDMESSAGENOTIFICATION APPELÉE - Message: ${messageId}, Conversation: ${conversationId}, Expéditeur: ${senderName}`);

    try {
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
            console.error(`Conversation ${conversationId} non trouvée`);
            return;
        }

        // Filtrer les participants qui ont des abonnements push actifs
        const participantsWithNotifications = conversation.participants.filter(
            participant => participant.user.pushSubscriptions.length > 0
        );

        if (participantsWithNotifications.length === 0) {
            console.log(`📱 Aucun participant avec abonnements push actifs pour la conversation ${conversationId}`);
            return;
        }

        console.log(`📨 [NOTIF] Participants hors ligne avec push: ${participantsWithNotifications.length}`);
        participantsWithNotifications.forEach(participant => {
            console.log(`📨 [NOTIF] - ${participant.user.username} (${participant.userId}): connecté=false, push=true (${participant.user.pushSubscriptions.length} abonnements)`);
        });

        // Créer un tag sûr pour la notification (basé sur le messageId pour éviter les doublons)
        const notificationTag = generateSafeTag('msg', messageId);

        console.log(`🏷️ Tag de notification généré: "${notificationTag}" (${notificationTag.length} caractères)`);

        // Créer le payload de notification
        const payload: PushNotificationPayload = {
            title: `Nouveau message de ${senderName}`,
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
                timestamp,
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

        // Envoyer les notifications à chaque participant (une seule fois par utilisateur)
        const notificationPromises = participantsWithNotifications.map(participant => {
            return sendPushNotificationToUser(participant.userId, payload);
        });

        const results = await Promise.allSettled(notificationPromises);

        // Compter les succès
        const successCount = results.filter(result => result.status === 'fulfilled' && result.value).length;

        console.log(`📨 Notifications envoyées pour le message ${messageId} à ${successCount} utilisateurs hors ligne`);

    } catch (error) {
        console.error('Erreur lors de l\'envoi des notifications de message:', error);
    }
}

/**
 * Sauvegarde un abonnement push pour un utilisateur
 */
export async function savePushSubscription(
    userId: string,
    subscription: {
        endpoint: string;
        keys: {
            p256dh: string;
            auth: string;
        };
    }
): Promise<boolean> {
    try {
        console.log(`📱 [SavePush] Tentative d'enregistrement pour userId: ${userId}`);
        console.log(`📱 [SavePush] Endpoint: ${subscription.endpoint.substring(0, 50)}...`);

        // Vérifier si l'utilisateur existe
        const user = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!user) {
            console.error(`❌ [SavePush] Utilisateur non trouvé: ${userId}`);
            return false;
        }

        console.log(`✅ [SavePush] Utilisateur trouvé: ${user.username} (@${user.shortId})`);

        // Vérifier si l'abonnement existe déjà
        const existingSubscription = await prisma.pushSubscription.findUnique({
            where: {
                userId_endpoint: {
                    userId,
                    endpoint: subscription.endpoint,
                },
            },
        });

        if (existingSubscription && existingSubscription.isActive) {
            console.log(`⏸️ [SavePush] Abonnement déjà existant et actif - ID: ${existingSubscription.id}`);
            // Vérifier si les clés ont changé et les mettre à jour si nécessaire
            if (existingSubscription.p256dh !== subscription.keys.p256dh ||
                existingSubscription.auth !== subscription.keys.auth) {
                console.log(`🔄 [SavePush] Mise à jour des clés de l'abonnement existant`);
                const updated = await prisma.pushSubscription.update({
                    where: { id: existingSubscription.id },
                    data: {
                        p256dh: subscription.keys.p256dh,
                        auth: subscription.keys.auth,
                        isActive: true,
                    },
                });
                console.log(`✅ [SavePush] Clés mises à jour - ID: ${updated.id}`);
            }
            return true;
        }

        const result = await prisma.pushSubscription.upsert({
            where: {
                userId_endpoint: {
                    userId,
                    endpoint: subscription.endpoint,
                },
            },
            update: {
                p256dh: subscription.keys.p256dh,
                auth: subscription.keys.auth,
                isActive: true,
            },
            create: {
                userId,
                endpoint: subscription.endpoint,
                p256dh: subscription.keys.p256dh,
                auth: subscription.keys.auth,
                isActive: true,
            },
        });

        console.log(`✅ [SavePush] Abonnement sauvegardé avec succès - ID: ${result.id}`);

        return true;
    } catch (error) {
        console.error('❌ [SavePush] Erreur lors de la sauvegarde:', error);
        return false;
    }
}

/**
 * Supprime un abonnement push
 */
export async function removePushSubscription(
    userId: string,
    endpoint: string
): Promise<boolean> {
    try {
        await prisma.pushSubscription.updateMany({
            where: {
                userId,
                endpoint,
            },
            data: {
                isActive: false,
            },
        });

        console.log(`🗑️ Abonnement push supprimé pour l'utilisateur ${userId}`);
        return true;
    } catch (error) {
        console.error('Erreur lors de la suppression de l\'abonnement push:', error);
        return false;
    }
}

/**
 * Teste l'envoi d'une notification push
 */
export async function testPushNotification(userId: string): Promise<boolean> {
    // Générer un tag sûr pour le test
    const testTag = generateSafeTag('test', userId);

    const payload: PushNotificationPayload = {
        title: '🧪 Test de notification',
        body: 'Si vous voyez cette notification, tout fonctionne correctement !',
        icon: '/icons/icon-192x192.png',
        badge: '/icons/icon-32x32.png',
        tag: testTag,
        data: {
            type: 'test',
            timestamp: new Date().toISOString(),
        },
        actions: [
            {
                action: 'dismiss',
                title: '✅ OK',
            }
        ],
        requireInteraction: false,
    };

    return await sendPushNotificationToUser(userId, payload);
}

export default {
    sendPushNotificationToUser,
    sendMessageNotification,
    savePushSubscription,
    removePushSubscription,
    testPushNotification,
};

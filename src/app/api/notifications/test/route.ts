import { NextRequest, NextResponse } from 'next/server';
import { testPushNotification, sendPushNotificationToUser } from '@/lib/push-notifications';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Route API pour tester les notifications push
 * POST /api/notifications/test
 */

export async function POST(request: NextRequest) {
    try {
        const body = await request.json().catch(() => ({}));

        // Récupérer l'utilisateur cible depuis le body ou header
        const targetUserId = body.userId || request.headers.get('x-user-id') || 'temp-user-id';
        const customMessage = body.message;
        const customTitle = body.title;

        console.log(`🧪 [Test API] Envoi de notification test à l'utilisateur: ${targetUserId}`);

        // Vérifier d'abord les abonnements existants
        const subscriptions = await prisma.pushSubscription.findMany({
            where: {
                userId: targetUserId,
                isActive: true,
            },
        });

        console.log(`🧪 [Test API] Abonnements trouvés pour ${targetUserId}: ${subscriptions.length}`);

        if (subscriptions.length === 0) {
            console.log(`🧪 [Test API] ❌ Aucun abonnement actif trouvé pour ${targetUserId}`);
            return NextResponse.json(
                {
                    error: 'Aucun abonnement push actif trouvé',
                    userId: targetUserId,
                    subscriptionsCount: 0
                },
                { status: 404 }
            );
        }

        // Log des détails des abonnements pour diagnostic
        subscriptions.forEach((sub, index) => {
            console.log(`🧪 [Test API] Abonnement ${index + 1}:`, {
                id: sub.id,
                endpoint: sub.endpoint.substring(0, 50) + '...',
                p256dhLength: sub.p256dh?.length || 0,
                authLength: sub.auth?.length || 0,
                isActive: sub.isActive
            });
        });

        let success: boolean;

        if (customMessage || customTitle) {
            // Notification personnalisée
            const payload = {
                title: customTitle || '🧪 Test de notification personnalisée',
                body: customMessage || 'Message de test personnalisé',
                icon: '/icons/icon-192x192.png',
                badge: '/icons/icon-32x32.png',
                tag: 'custom-test-notification',
                data: {
                    type: 'custom-test',
                    timestamp: new Date().toISOString(),
                    targetUser: targetUserId
                },
                actions: [
                    {
                        action: 'dismiss',
                        title: '✅ OK',
                    }
                ],
                requireInteraction: false,
            };

            success = await sendPushNotificationToUser(targetUserId, payload);
        } else {
            // Notification de test standard
            success = await testPushNotification(targetUserId);
        }

        console.log(`🧪 [Test API] Résultat de l'envoi: ${success ? '✅ Succès' : '❌ Échec'}`);

        if (!success) {
            return NextResponse.json(
                {
                    error: 'Erreur lors de l\'envoi de la notification',
                    userId: targetUserId,
                    subscriptionsCount: subscriptions.length,
                    subscriptions: subscriptions.map(sub => ({
                        id: sub.id,
                        endpoint: sub.endpoint.substring(0, 50) + '...',
                        p256dhLength: sub.p256dh?.length || 0,
                        authLength: sub.auth?.length || 0
                    }))
                },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            message: 'Notification de test envoyée',
            userId: targetUserId,
            customMessage: !!customMessage,
            subscriptionsCount: subscriptions.length
        });

    } catch (error: any) {
        console.error('🧪 [Test API] Erreur dans /api/notifications/test:', error);
        return NextResponse.json(
            { error: 'Erreur interne du serveur' },
            { status: 500 }
        );
    }
}

export async function GET() {
    return NextResponse.json(
        { error: 'Méthode non autorisée' },
        { status: 405 }
    );
}

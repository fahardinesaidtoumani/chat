import { NextRequest, NextResponse } from 'next/server';
import webpush from 'web-push';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserId } from '@/lib/auth';

/**
 * Route API pour envoyer des notifications push de manière sécurisée
 * Contourne le problème de limite de caractères dans le topic
 */
export async function POST(request: NextRequest) {
    try {
        const authenticatedUserId = getAuthenticatedUserId(request);
        if (!authenticatedUserId) {
            return NextResponse.json({ error: 'Authentification requise' }, { status: 401 });
        }

        // Configuration VAPID
        const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
        const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
        const vapidSubject = process.env.VAPID_SUBJECT || 'mailto:admin@chatapp.com';

        if (!vapidPublicKey || !vapidPrivateKey) {
            return NextResponse.json(
                { error: 'VAPID keys non configurées' },
                { status: 500 }
            );
        }

        webpush.setVapidDetails(
            vapidSubject,
            vapidPublicKey,
            vapidPrivateKey
        );

        // Récupérer les données de la requête
        const { userId, payload } = await request.json();

        if (!userId || !payload) {
            return NextResponse.json(
                { error: 'userId et payload sont requis' },
                { status: 400 }
            );
        }
        if (userId !== authenticatedUserId) {
            return NextResponse.json({ error: 'Non autorisé' }, { status: 403 });
        }
        if (
            typeof payload !== 'object' ||
            Array.isArray(payload) ||
            typeof payload.title !== 'string' ||
            typeof payload.body !== 'string' ||
            payload.title.length > 120 ||
            payload.body.length > 500
        ) {
            return NextResponse.json({ error: 'Payload de notification invalide' }, { status: 400 });
        }

        const safePayload = {
            title: payload.title,
            body: payload.body,
            tag: typeof payload.tag === 'string' ? payload.tag.slice(0, 32) : 'general',
        };

        // Trouver les abonnements actifs de l'utilisateur
        const subscriptions = await prisma.pushSubscription.findMany({
            where: {
                userId: userId,
                isActive: true,
            },
        });

        if (subscriptions.length === 0) {
            return NextResponse.json(
                {
                    success: false,
                    message: `Aucun abonnement push actif pour l'utilisateur ${userId}`
                }
            );
        }

        console.log(`[API Safe Push] Envoi de notification à ${userId} (${subscriptions.length} abonnements)`);

        // Résultats pour chaque abonnement
        const results = [];
        let successCount = 0;

        // Utiliser le tag de la notification comme topic pour assurer la cohérence
        const safeTopic = safePayload.tag.substring(0, 30) || 'general';

        // Envoyer la notification à chaque abonnement avec le même topic
        for (const subscription of subscriptions) {
            try {
                const pushSubscription = {
                    endpoint: subscription.endpoint,
                    keys: {
                        p256dh: subscription.p256dh,
                        auth: subscription.auth,
                    },
                };

                await webpush.sendNotification(
                    pushSubscription,
                    JSON.stringify(safePayload),
                    {
                        TTL: 60 * 60 * 24, // 24 heures
                        urgency: 'normal',
                        topic: safeTopic, // Utiliser le même topic pour tous les abonnements du même utilisateur
                    }
                );

                results.push({ subscriptionId: subscription.id, success: true });
                successCount++;
                console.log(`[API Safe Push] ✅ Notification envoyée à l'abonnement ${subscription.id} avec topic: ${safeTopic}`);
            } catch (error: unknown) {
                const statusCode = error && typeof error === 'object' && 'statusCode' in error
                    ? error.statusCode
                    : undefined;
                console.error(`[API Safe Push] ❌ Erreur notification push pour ${userId}:`, error);

                results.push({
                    subscriptionId: subscription.id,
                    success: false,
                    error: error instanceof Error ? error.message : 'Erreur inconnue'
                });

                // Si l'abonnement est invalide, le désactiver
                if (statusCode === 410 || statusCode === 404) {
                    await prisma.pushSubscription.update({
                        where: { id: subscription.id },
                        data: { isActive: false },
                    });
                    console.log(`[API Safe Push] 🗑️ Abonnement push désactivé pour ${userId} (erreur ${statusCode})`);
                }
            }
        }

        return NextResponse.json({
            success: successCount > 0,
            totalSubscriptions: subscriptions.length,
            successCount,
            results
        });

    } catch (error: unknown) {
        console.error('[API Safe Push] Erreur:', error);
        return NextResponse.json(
            { error: 'Erreur serveur' },
            { status: 500 }
        );
    }
}

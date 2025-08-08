import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import webpush from 'web-push';

// Configurer les clés VAPID
const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;

if (!vapidPublicKey || !vapidPrivateKey) {
    console.error('Les clés VAPID ne sont pas définies');
}

webpush.setVapidDetails(
    'mailto:test@example.com',
    vapidPublicKey || '',
    vapidPrivateKey || ''
);

/**
 * Route API pour tester une notification simple à Fahardine
 * POST /api/notifications/test-simple/fahardine
 */

export async function POST(request: NextRequest) {
    console.log('[Test Simple] Début du test de notification simple pour Fahardine');

    try {
        // Rechercher l'utilisateur fahardine
        const fahardine = await prisma.user.findFirst({
            where: {
                OR: [
                    { username: { contains: 'fahardine' } },
                    { displayName: { contains: 'fahardine' } }
                ]
            }
        });

        if (!fahardine) {
            return NextResponse.json(
                { error: 'Utilisateur Fahardine non trouvé' },
                { status: 404 }
            );
        }

        // Récupérer les souscriptions
        const userSubscriptions = await prisma.pushSubscription.findMany({
            where: { userId: fahardine.id }
        });

        if (userSubscriptions.length === 0) {
            return NextResponse.json(
                { error: 'Aucune souscription pour Fahardine' },
                { status: 400 }
            );
        }

        console.log(`[Test Simple] ${userSubscriptions.length} souscriptions trouvées`);

        // Payload de notification très simple
        const simplePayload = JSON.stringify({
            title: '🔔 Test Simple',
            body: 'Ceci est un test de notification simple',
            icon: '/icons/icon-192x192.png',
            tag: 'test-simple',
            timestamp: Date.now(),
            requireInteraction: false,
            silent: false
        });

        console.log('[Test Simple] Payload créé:', simplePayload);

        const results = [];

        for (const subscription of userSubscriptions) {
            try {
                console.log(`[Test Simple] Test pour souscription ${subscription.id}:`);
                console.log(`[Test Simple] - Endpoint: ${subscription.endpoint.substring(0, 60)}...`);
                console.log(`[Test Simple] - p256dh length: ${subscription.p256dh?.length}`);
                console.log(`[Test Simple] - auth length: ${subscription.auth?.length}`);

                const parsedSubscription = {
                    endpoint: subscription.endpoint,
                    keys: {
                        p256dh: subscription.p256dh,
                        auth: subscription.auth
                    }
                };

                // Test de validation des clés avant envoi
                if (!parsedSubscription.keys.p256dh || !parsedSubscription.keys.auth) {
                    throw new Error('Clés de souscription manquantes');
                }

                if (parsedSubscription.keys.p256dh.length !== 87) {
                    throw new Error(`p256dh invalide: ${parsedSubscription.keys.p256dh.length} chars au lieu de 87`);
                }

                if (parsedSubscription.keys.auth.length !== 22) {
                    throw new Error(`auth invalide: ${parsedSubscription.keys.auth.length} chars au lieu de 22`);
                }

                console.log(`[Test Simple] Envoi de la notification...`);

                const result = await webpush.sendNotification(
                    parsedSubscription,
                    simplePayload,
                    {
                        TTL: 60, // 1 minute
                        urgency: 'high'
                    }
                );

                console.log(`[Test Simple] ✅ Résultat d'envoi:`, result);

                results.push({
                    subscriptionId: subscription.id,
                    status: 'success',
                    endpoint: subscription.endpoint.substring(0, 50) + '...',
                    httpResponse: {
                        statusCode: result.statusCode,
                        headers: result.headers
                    }
                });

            } catch (error: any) {
                console.error(`[Test Simple] ❌ Erreur pour souscription ${subscription.id}:`, error);

                results.push({
                    subscriptionId: subscription.id,
                    status: 'error',
                    endpoint: subscription.endpoint.substring(0, 50) + '...',
                    error: error.message,
                    statusCode: error.statusCode,
                    details: error.body || error.response
                });

                // Ne pas supprimer automatiquement en mode test
            }
        }

        return NextResponse.json({
            message: `Test simple terminé pour Fahardine`,
            totalSubscriptions: userSubscriptions.length,
            results,
            payload: JSON.parse(simplePayload),
            timestamp: new Date().toISOString()
        });

    } catch (error: any) {
        console.error('[Test Simple] Erreur générale:', error);
        return NextResponse.json(
            { error: `Erreur lors du test: ${error.message}` },
            { status: 500 }
        );
    }
}

export async function GET() {
    return NextResponse.json(
        { error: 'Utilisez POST pour envoyer le test' },
        { status: 405 }
    );
}

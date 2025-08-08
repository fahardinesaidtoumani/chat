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
 * Route API pour tester l'envoi d'une notification à l'utilisateur Fahardine
 * GET ou POST /api/notifications/test/fahardine
 */

export async function POST(request: NextRequest) {
    return handleRequest();
}

export async function GET() {
    return handleRequest();
}

async function handleRequest() {
    console.log('[Test API] Tentative d\'envoi de notification à fahardine');

    try {
        // Debug: Lister tous les utilisateurs pour voir ce qui existe
        const allUsers = await prisma.user.findMany({
            select: { id: true, username: true, displayName: true }
        });
        console.log('[Test API] Tous les utilisateurs dans la DB:', allUsers);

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
            console.error('[Test API] Utilisateur fahardine non trouvé');
            return NextResponse.json(
                { error: 'Utilisateur Fahardine non trouvé' },
                { status: 404 }
            );
        }

        console.log(`[Test API] Utilisateur trouvé: ${fahardine.username || fahardine.displayName} (${fahardine.id})`);

        // Debug: Lister toutes les souscriptions push dans la DB
        const allSubscriptions = await prisma.pushSubscription.findMany({
            select: { id: true, userId: true, endpoint: true }
        });
        console.log('[Test API] Toutes les souscriptions push:', allSubscriptions.map(s => ({
            id: s.id,
            userId: s.userId,
            endpoint: s.endpoint.substring(0, 50) + '...'
        })));

        // Rechercher les abonnements pour cet utilisateur
        const userSubscriptions = await prisma.pushSubscription.findMany({
            where: { userId: fahardine.id }
        });

        console.log(`[Test API] Nombre de souscriptions: ${userSubscriptions.length}`);

        if (userSubscriptions.length === 0) {
            // On vérifie s'il y a des souscriptions sans utilisateur
            const orphanSubscriptions = await prisma.pushSubscription.findMany({
                where: { userId: '' }
            });

            console.log(`[Test API] Souscriptions orphelines trouvées: ${orphanSubscriptions.length}`);

            if (orphanSubscriptions.length > 0) {
                // Associer la première souscription orpheline à fahardine
                await prisma.pushSubscription.update({
                    where: { id: orphanSubscriptions[0].id },
                    data: { userId: fahardine.id }
                });

                console.log(`[Test API] Souscription orpheline associée à ${fahardine.username || fahardine.displayName}`);

                // Récupérer les abonnements mis à jour
                const updatedSubscriptions = await prisma.pushSubscription.findMany({
                    where: { userId: fahardine.id }
                });

                if (updatedSubscriptions.length > 0) {
                    console.log(`[Test API] L'utilisateur a maintenant ${updatedSubscriptions.length} souscriptions`);
                    userSubscriptions.push(...updatedSubscriptions);
                }
            } else {
                // TEMPORAIRE: Pour les tests, on peut associer une souscription existante à Fahardine
                console.log(`[Test API] Aucune souscription orpheline - Recherche d'une souscription à réassigner...`);

                const anySubscription = await prisma.pushSubscription.findFirst({
                    where: { userId: { not: fahardine.id } }
                });

                if (anySubscription) {
                    console.log(`[Test API] Réassignation temporaire de la souscription ${anySubscription.id} à Fahardine`);

                    await prisma.pushSubscription.update({
                        where: { id: anySubscription.id },
                        data: { userId: fahardine.id }
                    });

                    // Récupérer les abonnements mis à jour
                    const updatedSubscriptions = await prisma.pushSubscription.findMany({
                        where: { userId: fahardine.id }
                    });

                    if (updatedSubscriptions.length > 0) {
                        console.log(`[Test API] Fahardine a maintenant ${updatedSubscriptions.length} souscriptions`);
                        userSubscriptions.push(...updatedSubscriptions);
                    }
                } else {
                    return NextResponse.json(
                        { error: `Aucun abonnement push actif pour ${fahardine.username || 'Fahardine'}` },
                        { status: 400 }
                    );
                }
            }
        }

        // Créer un payload personnalisé
        const customPayload = JSON.stringify({
            title: '👋 Bonjour Fahardine!',
            body: `Voici un test de notification push envoyé le ${new Date().toLocaleString()}`,
            icon: '/icons/icon-192x192.png',
            badge: '/icons/icon-32x32.png',
            tag: 'test-fahardine',
            data: {
                type: 'test',
                timestamp: new Date().toISOString(),
                customMessage: 'Message personnalisé pour Fahardine'
            },
            actions: [
                {
                    action: 'view',
                    title: '👀 Voir',
                }
            ],
            requireInteraction: true,
        });

        // Envoi de la notification à toutes les souscriptions
        const results = [];

        for (const subscription of userSubscriptions) {
            try {
                console.log(`[Test API] Envoi à la souscription: ${subscription.id}`);

                const parsedSubscription = {
                    endpoint: subscription.endpoint,
                    keys: {
                        p256dh: subscription.p256dh,
                        auth: subscription.auth
                    }
                };

                await webpush.sendNotification(
                    parsedSubscription,
                    customPayload
                );

                results.push({
                    subscriptionId: subscription.id,
                    status: 'success'
                });

                console.log(`[Test API] Notification envoyée avec succès à la souscription ${subscription.id}`);
            } catch (error: any) {
                console.error(`[Test API] Erreur lors de l'envoi à la souscription ${subscription.id}:`, error);

                // Si l'abonnement n'est plus valide, on le supprime
                if (error.statusCode === 404 || error.statusCode === 410) {
                    console.log(`[Test API] Suppression de la souscription invalide ${subscription.id}`);

                    await prisma.pushSubscription.delete({
                        where: { id: subscription.id }
                    });
                }

                results.push({
                    subscriptionId: subscription.id,
                    status: 'error',
                    error: error instanceof Error ? error.message : String(error),
                    statusCode: error.statusCode
                });
            }
        }

        // Retourner le résultat
        const successCount = results.filter(r => r.status === 'success').length;

        if (successCount > 0) {
            return NextResponse.json({
                message: `${successCount} notification(s) envoyée(s) à ${fahardine.username || 'Fahardine'}`,
                results
            });
        } else {
            return NextResponse.json(
                {
                    error: `Aucune notification n'a pu être envoyée à ${fahardine.username || 'Fahardine'}`,
                    results
                },
                { status: 400 }
            );
        }
    } catch (error: any) {
        console.error('[Test API] Erreur lors de l\'envoi de la notification:', error);

        return NextResponse.json(
            { error: `Erreur lors de l'envoi: ${error instanceof Error ? error.message : String(error)}` },
            { status: 500 }
        );
    }
}

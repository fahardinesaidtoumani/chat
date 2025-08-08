import { NextRequest, NextResponse } from 'next/server';
import { savePushSubscription } from '@/lib/push-notifications';

/**
 * Route API pour s'abonner aux notifications push
 * POST /api/notifications/subscribe
 */

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { subscription } = body;

        console.log('📱 [API Subscribe] Début de la requête');
        console.log('📱 [API Subscribe] Headers reçus:', Object.fromEntries(request.headers.entries()));
        console.log('📱 [API Subscribe] Body reçu:', JSON.stringify(body, null, 2));

        if (!subscription || !subscription.endpoint || !subscription.keys) {
            console.error('📱 [API Subscribe] ❌ Données d\'abonnement invalides:', subscription);
            return NextResponse.json(
                { error: 'Données d\'abonnement invalides' },
                { status: 400 }
            );
        }

        // Récupérer l'ID de l'utilisateur depuis l'en-tête
        let userId = request.headers.get('x-user-id');
        console.log('📱 [API Subscribe] userId depuis header:', userId);

        // Si pas d'ID dans les en-têtes, retourner une erreur
        if (!userId || userId === 'temp-user-id') {
            console.error('📱 [API Subscribe] ❌ Utilisateur non authentifié. userId:', userId);
            return NextResponse.json(
                { error: 'Utilisateur non authentifié. Veuillez vous connecter pour activer les notifications.' },
                { status: 401 }
            );
        }

        console.log(`📱 [API Subscribe] Enregistrement d'un abonnement push pour l'utilisateur: ${userId}`);

        const success = await savePushSubscription(userId, {
            endpoint: subscription.endpoint,
            keys: {
                p256dh: subscription.keys.p256dh,
                auth: subscription.keys.auth,
            },
        });

        console.log(`📱 [API Subscribe] Résultat de savePushSubscription: ${success}`);

        if (!success) {
            console.error('📱 [API Subscribe] ❌ Échec de la sauvegarde de l\'abonnement');
            return NextResponse.json(
                { error: 'Erreur lors de la sauvegarde de l\'abonnement' },
                { status: 500 }
            );
        }

        console.log('📱 [API Subscribe] ✅ Abonnement sauvegardé avec succès');
        return NextResponse.json({
            success: true,
            message: 'Abonnement aux notifications push réussi'
        });

    } catch (error: any) {
        console.error('📱 [API Subscribe] ❌ Erreur dans /api/notifications/subscribe:', error);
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

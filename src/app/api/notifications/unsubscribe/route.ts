import { NextRequest, NextResponse } from 'next/server';
import { removePushSubscription } from '@/lib/push-notifications';
import { getAuthenticatedUserId } from '@/lib/auth';

/**
 * Route API pour se désabonner des notifications push
 * POST /api/notifications/unsubscribe
 */

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { endpoint } = body;

        if (!endpoint) {
            return NextResponse.json(
                { error: 'Endpoint d\'abonnement requis' },
                { status: 400 }
            );
        }

        const userId = getAuthenticatedUserId(request);
        if (!userId) {
            return NextResponse.json(
                { error: 'Authentification requise' },
                { status: 401 }
            );
        }

        const success = await removePushSubscription(userId, endpoint);

        if (!success) {
            return NextResponse.json(
                { error: 'Erreur lors de la suppression de l\'abonnement' },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            message: 'Désabonnement des notifications push réussi'
        });

    } catch (error: unknown) {
        console.error('Erreur dans /api/notifications/unsubscribe:', error);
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

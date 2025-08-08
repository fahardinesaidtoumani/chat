import { NextRequest, NextResponse } from 'next/server';
import { removePushSubscription } from '@/lib/push-notifications';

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

        // TODO: Récupérer l'ID de l'utilisateur depuis la session
        const userId = request.headers.get('x-user-id') || 'temp-user-id';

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

    } catch (error: any) {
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

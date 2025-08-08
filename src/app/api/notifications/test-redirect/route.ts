import { NextRequest, NextResponse } from 'next/server';
import { sendPushNotificationToUser } from '@/lib/push-notifications';

/**
 * Route de test pour vérifier si l'API safe-push est utilisée
 */
export async function POST(request: NextRequest) {
    try {
        const { userId } = await request.json();

        if (!userId) {
            return NextResponse.json(
                { error: 'userId est requis' },
                { status: 400 }
            );
        }

        console.log(`🧪 Test de redirection safe-push pour ${userId}`);

        const result = await sendPushNotificationToUser(userId, {
            title: '🧪 Test de redirection API safe-push',
            body: 'Cette notification teste si l\'API safe-push est bien utilisée',
            tag: `test-safe-push-${Date.now()}`,
            data: {
                type: 'test',
                timestamp: new Date().toISOString(),
            }
        });

        return NextResponse.json({
            success: result,
            message: result
                ? 'Notification envoyée avec succès via redirection API safe-push'
                : 'Échec de l\'envoi de notification via redirection API safe-push'
        });

    } catch (error: any) {
        console.error('Erreur lors du test de redirection safe-push:', error);
        return NextResponse.json(
            { error: error.message || 'Erreur serveur' },
            { status: 500 }
        );
    }
}

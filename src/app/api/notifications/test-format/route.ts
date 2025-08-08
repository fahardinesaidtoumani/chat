import { NextRequest, NextResponse } from 'next/server';
import { sendMessageNotification } from '@/lib/push-notifications';

/**
 * Route de test pour vérifier le nouveau format de notification "Nouveau message de..."
 */
export async function POST(request: NextRequest) {
    try {
        const { userId } = await request.json();

        const testUserId = userId || 'cmdwg3r500002jfual2xwhj5i';

        console.log(`🧪 Test de notification avec nouveau format pour ${testUserId}`);

        await sendMessageNotification({
            conversationId: 'cmdxkzfhi0004jfasrdru79t2',
            messageId: 'test-msg-' + Date.now(),
            senderId: 'cmdxkqq4g0000jfas9j0m5dke',
            senderName: 'Testuser',
            messageText: 'Salut ! Voici un test du nouveau format de notification. Est-ce que ça fonctionne bien ?',
            timestamp: new Date().toISOString(),
        });

        return NextResponse.json({
            success: true,
            message: 'Test de notification avec nouveau format envoyé',
            expectedTitle: 'Nouveau message de Testuser'
        });

    } catch (error) {
        console.error('Erreur lors du test de notification:', error);
        return NextResponse.json(
            { error: 'Erreur lors du test de notification' },
            { status: 500 }
        );
    }
}

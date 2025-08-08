import { NextRequest, NextResponse } from 'next/server';
import { sendMessageNotification } from '@/lib/push-notifications';

/**
 * Route API pour tester l'envoi de notifications avec des IDs longs
 * POST /api/notifications/test-long-tag
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const {
            userId = 'cmdwg3r500002jfual2xwhj5i' // ID par défaut du log d'erreur
        } = body;

        // Utiliser des IDs très longs pour tester la génération de tags sûrs
        const longConversationId = 'cmdxkzfhi0004jfasrdru79t2veryverylongextracharacterstotest';
        const longMessageId = 'cmdyjcla50001jf3qmt19ivojverylongmessageidfortagtesting';

        console.log('📱 Test d\'envoi de notification avec IDs longs:', {
            conversationId: longConversationId,
            messageId: longMessageId,
            userId
        });

        await sendMessageNotification({
            conversationId: longConversationId,
            messageId: longMessageId,
            senderId: 'cmdxkqq4g0000jfas9j0m5dke',
            senderName: 'Testuser',
            messageText: 'Ceci est un message de test avec des identifiants très longs pour vérifier que la génération de tags fonctionne correctement.',
            timestamp: new Date().toISOString(),
        });

        return NextResponse.json({
            success: true,
            message: 'Test de notification avec IDs longs envoyé avec succès',
            conversationId: longConversationId,
            messageId: longMessageId
        });

    } catch (error: any) {
        console.error('Erreur lors du test de notification avec IDs longs:', error);
        return NextResponse.json(
            { error: error.message || 'Erreur interne du serveur' },
            { status: 500 }
        );
    }
}

export async function GET() {
    return NextResponse.json({
        info: 'Route de test pour les notifications avec IDs longs',
        usage: 'POST avec userId optionnel'
    });
}

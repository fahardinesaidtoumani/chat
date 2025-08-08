import { NextRequest, NextResponse } from 'next/server';
import { sendMessageNotification } from '@/lib/push-notifications';

/**
 * Route API pour tester l'envoi de notifications de message
 * POST /api/notifications/test-message
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const {
            conversationId = 'test-conversation',
            messageId = 'test-message',
            senderId = 'test-sender',
            senderName = 'Test User',
            messageText = 'Ceci est un message de test pour les notifications push',
            timestamp = new Date().toISOString()
        } = body;

        console.log('📱 Test d\'envoi de notification de message:', {
            conversationId,
            messageId,
            senderId,
            senderName,
            messageText: messageText.substring(0, 50) + '...'
        });

        await sendMessageNotification({
            conversationId,
            messageId,
            senderId,
            senderName,
            messageText,
            timestamp,
        });

        return NextResponse.json({
            success: true,
            message: 'Notification de message envoyée avec succès'
        });

    } catch (error: any) {
        console.error('Erreur lors du test de notification de message:', error);
        return NextResponse.json(
            { error: error.message || 'Erreur interne du serveur' },
            { status: 500 }
        );
    }
}

export async function GET() {
    return NextResponse.json({
        info: 'Route de test pour les notifications de message',
        usage: 'POST avec conversationId, messageId, senderId, senderName, messageText'
    });
}

import { NextRequest, NextResponse } from 'next/server';
import { sendMessageNotification } from '@/lib/push-notifications';

/**
 * Route de test pour vérifier la génération de topic sûr
 */
export async function POST(request: NextRequest) {
    try {
        const { userId, conversationId, messageId } = await request.json();

        if (!userId || !conversationId || !messageId) {
            return NextResponse.json(
                { error: 'userId, conversationId et messageId sont requis' },
                { status: 400 }
            );
        }

        // Test avec les mêmes IDs que ceux qui ont causé l'erreur
        const testConversationId = conversationId || 'cmdxkzfhi0004jfasrdru79t2';
        const testMessageId = messageId || 'cmdyjcla50001jf3qmt19ivoj';
        const testUserId = userId || 'cmdwg3r500002jfual2xwhj5i';

        console.log(`🧪 Test de notification avec topic sûr:`);
        console.log(`   - userId: ${testUserId}`);
        console.log(`   - conversationId: ${testConversationId}`);
        console.log(`   - messageId: ${testMessageId}`);

        await sendMessageNotification({
            conversationId: testConversationId,
            messageId: testMessageId,
            senderId: 'test-sender',
            senderName: 'Test Sender',
            messageText: 'Test de notification avec topic sûr pour résoudre l\'erreur de 32 caractères.',
            timestamp: new Date().toISOString(),
        });

        return NextResponse.json({
            success: true,
            message: 'Test de notification avec topic sûr envoyé',
            data: {
                userId: testUserId,
                conversationId: testConversationId,
                messageId: testMessageId
            }
        });

    } catch (error) {
        console.error('Erreur lors du test de notification avec topic:', error);
        return NextResponse.json(
            { error: 'Erreur lors du test de notification' },
            { status: 500 }
        );
    }
}

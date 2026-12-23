import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendMessageNotification } from '@/lib/push-notifications';
import { getAuthenticatedUserId } from '@/lib/auth';

/**
 * Route API pour envoyer un message et déclencher des notifications push
 * POST /api/messages/send
 */
export async function POST(request: NextRequest) {
    try {
        const senderId = getAuthenticatedUserId(request)
        if (!senderId) {
            return NextResponse.json({ error: 'Authentification requise' }, { status: 401 })
        }

        const body = await request.json();
        const { content, conversationId, type = 'TEXT', metadata } = body;

        if (!content || !conversationId) {
            return NextResponse.json(
                { error: 'Content et conversationId sont requis' },
                { status: 400 }
            );
        }

        // Vérifier que la conversation existe
        const conversation = await prisma.conversation.findUnique({
            where: { id: conversationId },
            include: {
                participants: true
            }
        });

        if (!conversation) {
            return NextResponse.json(
                { error: 'Conversation non trouvée' },
                { status: 404 }
            );
        }

        // Vérifier que l'utilisateur est un participant
        const isParticipant = conversation.participants.some(p => p.userId === senderId);
        if (!isParticipant) {
            return NextResponse.json(
                { error: 'Utilisateur non autorisé pour cette conversation' },
                { status: 403 }
            );
        }

        // Créer le message dans la base de données
        const isMedia = ['IMAGE', 'VIDEO', 'AUDIO', 'FILE'].includes(type)
        const message = await prisma.message.create({
            data: {
                content,
                conversationId,
                senderId,
                type,
                metadata,
                status: 'SENT',
                mediaUrl: isMedia ? content : null,
                mediaType: isMedia && metadata?.mimeType ? metadata.mimeType : null,
            },
            include: {
                sender: {
                    select: {
                        id: true,
                        username: true,
                        displayName: true,
                        shortId: true,
                        avatar: true,
                    }
                }
            }
        });

        // Mettre à jour la date de la conversation
        await prisma.conversation.update({
            where: { id: conversationId },
            data: { updatedAt: new Date() }
        });

        // Envoyer des notifications push aux participants
        try {
            await sendMessageNotification({
                conversationId,
                messageId: message.id,
                senderId,
                senderName: message.sender.displayName || message.sender.username,
                messageText: content,
                timestamp: message.createdAt.toISOString(),
            });
            console.log(`📱 Notifications push traitées pour le message ${message.id}`);
        } catch (notificationError) {
            console.error('Erreur lors de l\'envoi des notifications push:', notificationError);
            // Ne pas faire échouer l'envoi du message si les notifications échouent
        }

        return NextResponse.json({
            success: true,
            message: message,
        });

    } catch (error: any) {
        console.error('Erreur dans /api/messages/send:', error);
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

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
    try {
        const { conversationId, userId } = await request.json()

        if (!conversationId || !userId) {
            return NextResponse.json({ error: 'conversationId et userId sont requis' }, { status: 400 })
        }

        // Mettre à jour lastReadAt pour le participant
        await prisma.conversationParticipant.updateMany({
            where: { conversationId, userId },
            data: { lastReadAt: new Date() }
        })

        // Optionnel: marquer comme lus les messages des autres utilisateurs déjà reçus
        await prisma.message.updateMany({
            where: { conversationId, senderId: { not: userId }, readAt: null },
            data: { status: 'READ', readAt: new Date() }
        })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Erreur conversations/read:', error)
        return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
    }
}



import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthenticatedUserId } from '@/lib/auth'

export async function POST(request: NextRequest) {
    try {
        const userId = getAuthenticatedUserId(request)
        if (!userId) {
            return NextResponse.json({ error: 'Authentification requise' }, { status: 401 })
        }

        const { messageId } = await request.json()

        if (!messageId) {
            return NextResponse.json({ error: 'messageId est requis' }, { status: 400 })
        }

        const message = await prisma.message.findFirst({
            where: {
                id: messageId,
                conversation: { participants: { some: { userId } } },
                senderId: { not: userId }
            },
            select: { id: true }
        })
        if (!message) {
            return NextResponse.json({ error: 'Message non trouvé' }, { status: 404 })
        }

        const updatedMessage = await prisma.message.update({
            where: { id: messageId },
            data: {
                readAt: new Date(),
                status: 'READ',
            },
        })

        return NextResponse.json(updatedMessage)
    } catch (error) {
        console.error('Erreur lors du marquage du message comme lu:', error)
        return NextResponse.json(
            { error: 'Erreur lors du marquage du message comme lu' },
            { status: 500 }
        )
    }
}

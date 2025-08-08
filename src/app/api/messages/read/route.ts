import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
    try {
        const { messageId } = await request.json()

        if (!messageId) {
            return NextResponse.json({ error: 'messageId est requis' }, { status: 400 })
        }

        // Mettre à jour le message avec la date de lecture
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

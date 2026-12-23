import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthenticatedUserId } from '@/lib/auth'

export async function GET(request: NextRequest) {
    try {
        const userId = getAuthenticatedUserId(request)
        if (!userId) {
            return NextResponse.json({ error: 'Authentification requise' }, { status: 401 })
        }

        const url = new URL(request.url)
        const conversationId = url.searchParams.get('conversationId')
        const limitParam = url.searchParams.get('limit')
        const beforeParam = url.searchParams.get('before')

        if (!conversationId) {
            return NextResponse.json({ error: "L'ID de la conversation est requis" }, { status: 400 })
        }

        const participant = await prisma.conversationParticipant.findUnique({
            where: { conversationId_userId: { conversationId, userId } },
            select: { id: true }
        })
        if (!participant) {
            return NextResponse.json({ error: 'Conversation non trouvée' }, { status: 404 })
        }

        // Pagination : limit (par défaut 15), before (timestamp ISO ou id)
        const limit = limitParam ? Math.max(1, Math.min(50, parseInt(limitParam))) : 15;

        let where: any = { conversationId };
        if (beforeParam) {
            // On accepte un timestamp ISO ou un id de message
            // Si before est un timestamp, on prend les messages plus anciens
            // Si before est un id, on récupère le createdAt de ce message puis on filtre
            let beforeDate: Date | null = null;
            if (/^\d{4}-\d{2}-\d{2}T/.test(beforeParam)) {
                beforeDate = new Date(beforeParam);
            } else {
                // Chercher le message pour obtenir sa date
                const refMsg = await prisma.message.findUnique({
                    where: { id: beforeParam },
                    select: { createdAt: true }
                });
                if (refMsg?.createdAt) beforeDate = refMsg.createdAt;
            }
            if (beforeDate) {
                where.createdAt = { lt: beforeDate };
            }
        }

        // On récupère les messages les plus récents en dernier (ordre descendant, puis on reverse côté client)
        const messages = await prisma.message.findMany({
            where,
            include: {
                sender: {
                    select: {
                        id: true,
                        username: true,
                        displayName: true,
                        shortId: true,
                        avatar: true,
                        isOnline: true,
                        lastSeen: true,
                        createdAt: true,
                        updatedAt: true,
                    }
                }
            },
            orderBy: {
                createdAt: 'desc' // Du plus récent au plus ancien
            },
            take: limit
        })

        // On renvoie dans l'ordre du plus ancien au plus récent
        return NextResponse.json(messages.reverse())
    } catch (error) {
        console.error('Erreur lors de la récupération des messages:', error)
        return NextResponse.json(
            { error: 'Erreur lors de la récupération des messages' },
            { status: 500 }
        )
    }
}

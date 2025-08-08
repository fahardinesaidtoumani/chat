import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
    try {
        const { userId, status } = await request.json()

        if (!userId) {
            return NextResponse.json({ error: 'userId requis' }, { status: 400 })
        }

        // Mettre à jour le statut et lastSeen de l'utilisateur
        const user = await prisma.user.update({
            where: { id: userId },
            data: {
                isOnline: status === 'online',
                lastSeen: new Date()
            }
        })

        return NextResponse.json({ success: true, user })
    } catch (error) {
        console.error('Erreur lors de la mise à jour du statut:', error)
        return NextResponse.json(
            { error: 'Erreur interne du serveur' },
            { status: 500 }
        )
    }
}

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const userId = searchParams.get('userId')

        if (!userId) {
            return NextResponse.json({ error: 'userId requis' }, { status: 400 })
        }

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                isOnline: true,
                lastSeen: true
            }
        })

        if (!user) {
            return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 })
        }

        // Vérifier si l'utilisateur est vraiment en ligne (moins de 2 minutes d'inactivité)
        const now = new Date()
        const lastSeen = new Date(user.lastSeen || user.lastSeen)
        const minutesInactive = (now.getTime() - lastSeen.getTime()) / (1000 * 60)

        // Si l'utilisateur est marqué en ligne mais inactif depuis plus de 2 minutes, le marquer hors ligne
        if (user.isOnline && minutesInactive > 2) {
            await prisma.user.update({
                where: { id: userId },
                data: { isOnline: false }
            })

            return NextResponse.json({
                ...user,
                isOnline: false
            })
        }

        return NextResponse.json(user)
    } catch (error) {
        console.error('Erreur lors de la récupération du statut:', error)
        return NextResponse.json(
            { error: 'Erreur interne du serveur' },
            { status: 500 }
        )
    }
}

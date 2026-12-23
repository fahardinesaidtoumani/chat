import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthenticatedUserId } from '@/lib/auth'

export async function GET(request: NextRequest) {
    try {
        const userId = getAuthenticatedUserId(request)
        if (!userId) {
            return NextResponse.json({ error: 'Authentification requise' }, { status: 401 })
        }

        // Récupérer toutes les conversations de l'utilisateur
        const conversations = await prisma.conversation.findMany({
            where: {
                participants: {
                    some: {
                        userId
                    }
                }
            },
            include: {
                participants: {
                    include: {
                        user: {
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
                    }
                },
                messages: {
                    orderBy: {
                        createdAt: 'desc'
                    },
                    take: 1,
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
                    }
                }
            },
            orderBy: {
                updatedAt: 'desc'
            }
        })

        // Calcul du nombre de messages non lus par conversation pour cet utilisateur
        const formattedConversations = await Promise.all(conversations.map(async (conversation) => {
            const lastReadAt = conversation.participants.find(p => p.userId === userId)?.lastReadAt || null

            // Compter les messages non lus: messages créés après lastReadAt ET envoyés par quelqu'un d'autre
            const unreadCount = await prisma.message.count({
                where: {
                    conversationId: conversation.id,
                    senderId: { not: userId },
                    ...(lastReadAt
                        ? { createdAt: { gt: lastReadAt } }
                        : {}),
                    // Si lastReadAt est null (jamais ouvert), tous les messages des autres sont non lus
                }
            })

            return {
                ...conversation,
                lastMessage: conversation.messages[0] || null,
                unreadCount
            }
        }))

        return NextResponse.json(formattedConversations)
    } catch (error) {
        console.error('Erreur lors de la récupération des conversations:', error)
        return NextResponse.json(
            { error: 'Erreur lors de la récupération des conversations' },
            { status: 500 }
        )
    }
}

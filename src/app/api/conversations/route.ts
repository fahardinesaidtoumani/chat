import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
    try {
        const url = new URL(request.url)
        const userId = url.searchParams.get('userId')

        if (!userId) {
            return NextResponse.json({ error: "L'ID de l'utilisateur est requis" }, { status: 400 })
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

        // Formater les conversations pour correspondre au format attendu par le frontend
        const formattedConversations = conversations.map(conversation => ({
            ...conversation,
            lastMessage: conversation.messages[0] || null,
            // Calculer le nombre de messages non lus (ceci est une simplification, à implémenter correctement)
            unreadCount: 0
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

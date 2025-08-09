import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

interface CreateConversationRequest {
  type: 'DIRECT' | 'GROUP'
  name?: string
  participantIds: string[]
}

export async function POST(request: NextRequest) {
  try {
    const body: CreateConversationRequest = await request.json()
    const { type, name, participantIds } = body

    // Validation
    if (!participantIds || participantIds.length < 2) {
      return NextResponse.json(
        { error: 'Au moins 2 participants sont requis' },
        { status: 400 }
      )
    }

    if (type === 'GROUP' && (!name || name.trim().length === 0)) {
      return NextResponse.json(
        { error: 'Le nom du groupe est requis pour les conversations de groupe' },
        { status: 400 }
      )
    }

    // Pour les conversations directes, vérifier qu'il n'y a que 2 participants
    if (type === 'DIRECT' && participantIds.length !== 2) {
      return NextResponse.json(
        { error: 'Les conversations directes ne peuvent avoir que 2 participants' },
        { status: 400 }
      )
    }

    // Vérifier si une conversation directe existe déjà entre ces utilisateurs
    if (type === 'DIRECT') {
      const [userId1, userId2] = participantIds;
      const existingConversation = await prisma.conversation.findFirst({
        where: {
          type: 'DIRECT',
          participants: {
            every: {
              userId: { in: [userId1, userId2] },
            },
          },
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
              createdAt: 'desc'
            },
            take: 1
          }
        }
      });

      if (existingConversation) {
        // Calculer le nombre de non lus pour le demandeur (userId1 supposé être l'appelant ici)
        const lastReadAt = existingConversation.participants.find(p => p.userId === userId1)?.lastReadAt || null
        const unreadCount = await prisma.message.count({
          where: {
            conversationId: existingConversation.id,
            senderId: { not: userId1 },
            ...(lastReadAt ? { createdAt: { gt: lastReadAt } } : {})
          }
        })

        // Retourner la conversation existante avec lastMessage et unreadCount
        return NextResponse.json({
          ...existingConversation,
          lastMessage: existingConversation.messages[0] || null,
          messages: existingConversation.messages,
          unreadCount
        })
      }
    }

    // Vérifier que tous les utilisateurs existent
    const users = await prisma.user.findMany({
      where: {
        id: { in: participantIds }
      }
    })

    if (users.length !== participantIds.length) {
      return NextResponse.json(
        { error: 'Un ou plusieurs utilisateurs n\'existent pas' },
        { status: 400 }
      )
    }

    // Créer la nouvelle conversation avec les participants
    const conversation = await prisma.conversation.create({
      data: {
        type,
        name: type === 'GROUP' ? name : null,
        participants: {
          create: participantIds.map(userId => ({
            userId,
            joinedAt: new Date()
          }))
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
      }
    })

    // Créer un message système pour les groupes
    if (type === 'GROUP') {
      await prisma.message.create({
        data: {
          content: `Conversation de groupe "${name}" créée`,
          type: 'SYSTEM',
          senderId: participantIds[0], // Le créateur
          conversationId: conversation.id,
          metadata: {
            systemType: 'CONVERSATION_CREATED'
          }
        }
      })
    }

    // Formatage de la réponse pour correspondre aux types frontend
    const response = {
      id: conversation.id,
      type: conversation.type,
      name: conversation.name,
      participants: conversation.participants,
      messages: conversation.messages,
      lastMessage: null,
      unreadCount: 0,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
    }

    return NextResponse.json(response, { status: 201 })
  } catch (error) {
    console.error('Erreur lors de la création de la conversation:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la création de la conversation' },
      { status: 500 }
    )
  }
}

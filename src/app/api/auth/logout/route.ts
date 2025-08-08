import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    // En production, récupérer l'utilisateur depuis la session/JWT
    const authHeader = request.headers.get('authorization')
    
    if (authHeader) {
      // TODO: Décoder le token JWT pour récupérer l'ID utilisateur
      // Pour maintenant, on suppose que l'ID est dans le header
      const userId = authHeader.replace('Bearer ', '')
      
      if (userId && userId !== 'null' && userId !== 'undefined') {
        // Mettre à jour le statut hors ligne
        await prisma.user.update({
          where: {
            id: userId
          },
          data: {
            isOnline: false,
            lastSeen: new Date()
          }
        })
      }
    }

    return NextResponse.json({ success: true })

  } catch (error) {
    console.error('Erreur lors de la déconnexion:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}
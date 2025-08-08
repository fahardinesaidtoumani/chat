import { NextRequest, NextResponse } from 'next/server'
import { generateRegistrationOptionsForUser } from '@/lib/webauth'
import { storeRegistrationSession } from '@/lib/webauth-session'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const { username } = await request.json()

    if (!username || typeof username !== 'string') {
      return NextResponse.json(
        { error: 'Nom d\'utilisateur requis' },
        { status: 400 }
      )
    }

    // Vérifier si l'utilisateur existe déjà
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { username: username },
          { shortId: username.startsWith('@') ? username.substring(1) : username }
        ]
      }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'Cet utilisateur existe déjà' },
        { status: 409 }
      )
    }

    // Générer un ID temporaire pour la session d'inscription
    const tempUserId = `temp_${Date.now()}_${Math.random().toString(36).substring(2)}`

    // Générer les options d'inscription
    const options = await generateRegistrationOptionsForUser({
      id: tempUserId,
      username: username,
      displayName: username
    })

    // Stocker le challenge en session
    storeRegistrationSession(username, options.challenge, tempUserId)

    console.log('Registration session stored for:', username)

    return NextResponse.json(options)

  } catch (error) {
    console.error('Erreur lors de la génération des options d\'inscription:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}
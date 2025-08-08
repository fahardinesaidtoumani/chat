import { NextRequest, NextResponse } from 'next/server'
import { generateAuthenticationOptionsForUser } from '@/lib/webauth'
import { storeAuthenticationSession } from '@/lib/webauth-session'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const { username } = await request.json()

    // Si pas de nom d'utilisateur fourni, utiliser la détection automatique
    if (!username) {
      // Pour la détection automatique, nous n'avons pas besoin de credentials existantes
      // WebAuthn va utiliser toutes les credentials disponibles sur l'appareil
      const options = await generateAuthenticationOptionsForUser([])
      
      // Stocker le challenge avec un identifiant temporaire
      storeAuthenticationSession('__auto_detect__', options.challenge)
      
      console.log('Authentication session stored for auto-detection')
      return NextResponse.json(options)
    }

    if (typeof username !== 'string') {
      return NextResponse.json(
        { error: 'Nom d\'utilisateur invalide' },
        { status: 400 }
      )
    }

    // Trouver l'utilisateur et ses credentials
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: username },
          { shortId: username.startsWith('@') ? username.substring(1) : username }
        ]
      },
      include: {
        credentials: true
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'Utilisateur non trouvé' },
        { status: 404 }
      )
    }

    if (user.credentials.length === 0) {
      return NextResponse.json(
        { error: 'Aucune credential enregistrée pour cet utilisateur' },
        { status: 400 }
      )
    }

    // Convertir les credentials pour WebAuthn
    const userCredentials = user.credentials.map(cred => ({
      credentialID: cred.credentialID,
      credentialPublicKey: cred.credentialPublicKey,
      counter: cred.counter,
      credentialDeviceType: cred.credentialDeviceType,
      credentialBackedUp: cred.credentialBackedUp,
      transports: JSON.parse(cred.transports || '[]') as AuthenticatorTransport[]
    }))

    // Générer les options d'authentification
    const options = await generateAuthenticationOptionsForUser(userCredentials)

    // Stocker le challenge en session
    storeAuthenticationSession(username, options.challenge)

    console.log('Authentication session stored for:', username)

    return NextResponse.json(options)

  } catch (error) {
    console.error('Erreur lors de la génération des options d\'authentification:', error)
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    )
  }
}
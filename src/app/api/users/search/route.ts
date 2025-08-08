import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')

    if (!query || query.trim().length === 0) {
      return NextResponse.json([])
    }

    // Rechercher tous les utilisateurs et filtrer côté serveur pour la recherche insensitive
    // SQLite ne supporte pas bien le mode insensitive avec contains
    const allUsers = await prisma.user.findMany({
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
      },
      orderBy: [
        { isOnline: 'desc' }, // Utilisateurs en ligne en premier
        { username: 'asc' }
      ]
    })

    // Filtrer les résultats côté serveur (recherche insensitive)
    const searchTerm = query.trim().toLowerCase()
    const filteredUsers = allUsers.filter(user => {
      const username = user.username?.toLowerCase() || ''
      const displayName = user.displayName?.toLowerCase() || ''
      const shortId = user.shortId?.toLowerCase() || ''
      
      return username.includes(searchTerm) || 
             displayName.includes(searchTerm) || 
             shortId.includes(searchTerm)
    })

    // Limiter à 20 résultats
    const users = filteredUsers.slice(0, 20)

    return NextResponse.json(users)
  } catch (error) {
    console.error('Erreur lors de la recherche d\'utilisateurs:', error)
    return NextResponse.json(
      { error: 'Erreur lors de la recherche d\'utilisateurs' },
      { status: 500 }
    )
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'

// Obtenir le profil utilisateur
export async function GET(request: NextRequest) {
    try {
        // Essayer différentes sources pour l'ID utilisateur
        let userId = request.headers.get('user-id') ||
            request.headers.get('x-user-id')

        console.log('🔍 Headers reçus:', {
            'user-id': request.headers.get('user-id'),
            'x-user-id': request.headers.get('x-user-id'),
            'userId final': userId
        })

        if (!userId) {
            return NextResponse.json(
                { error: 'ID utilisateur requis' },
                { status: 401 }
            )
        }

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                username: true,
                displayName: true,
                shortId: true,
                avatar: true,
                isOnline: true,
                lastSeen: true,
                createdAt: true,
                updatedAt: true
            }
        })

        if (!user) {
            return NextResponse.json(
                { error: 'Utilisateur non trouvé' },
                { status: 404 }
            )
        }

        return NextResponse.json({ user })

    } catch (error) {
        console.error('Erreur lors de la récupération du profil:', error)
        return NextResponse.json(
            { error: 'Erreur interne du serveur' },
            { status: 500 }
        )
    }
}

// Mettre à jour le profil utilisateur
export async function PUT(request: NextRequest) {
    try {
        // Essayer différentes sources pour l'ID utilisateur
        let userId = request.headers.get('user-id') ||
            request.headers.get('x-user-id')

        console.log('🔍 PUT Headers reçus:', {
            'user-id': request.headers.get('user-id'),
            'x-user-id': request.headers.get('x-user-id'),
            'userId final': userId
        })

        if (!userId) {
            return NextResponse.json(
                { error: 'ID utilisateur requis' },
                { status: 401 }
            )
        }

        const body = await request.json()
        const { displayName } = body

        // Validation
        if (!displayName || typeof displayName !== 'string') {
            return NextResponse.json(
                { error: 'Nom d\'affichage requis' },
                { status: 400 }
            )
        }

        if (displayName.length < 2 || displayName.length > 50) {
            return NextResponse.json(
                { error: 'Le nom d\'affichage doit contenir entre 2 et 50 caractères' },
                { status: 400 }
            )
        }

        // Vérifier l'unicité du displayName (optionnel - selon vos besoins)
        const existingUser = await prisma.user.findFirst({
            where: {
                displayName: displayName,
                NOT: {
                    id: userId
                }
            }
        })

        if (existingUser) {
            return NextResponse.json(
                { error: 'Ce nom d\'affichage est déjà utilisé' },
                { status: 409 }
            )
        }

        // Mettre à jour le profil (SEULEMENT le displayName, PAS le username)
        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: {
                displayName: displayName.trim(),
                updatedAt: new Date()
            },
            select: {
                id: true,
                username: true,
                displayName: true,
                shortId: true,
                isOnline: true,
                lastSeen: true,
                createdAt: true,
                updatedAt: true
                // avatar: true - Temporairement commenté
            }
        })

        return NextResponse.json({
            success: true,
            user: updatedUser
        })

    } catch (error) {
        console.error('Erreur lors de la mise à jour du profil:', error)
        return NextResponse.json(
            { error: 'Erreur interne du serveur' },
            { status: 500 }
        )
    }
}

// Mettre à jour l'avatar utilisateur
export async function POST(request: NextRequest) {
    try {
        // Essayer différentes sources pour l'ID utilisateur
        let userId = request.headers.get('user-id') ||
            request.headers.get('x-user-id')

        console.log('🔍 POST Headers reçus:', {
            'user-id': request.headers.get('user-id'),
            'x-user-id': request.headers.get('x-user-id'),
            'userId final': userId
        })

        if (!userId) {
            return NextResponse.json(
                { error: 'ID utilisateur requis' },
                { status: 401 }
            )
        }

        const formData = await request.formData()
        const file = formData.get('avatar') as File

        if (!file) {
            return NextResponse.json(
                { error: 'Fichier avatar requis' },
                { status: 400 }
            )
        }

        // Validation du fichier
        if (file.size > 5 * 1024 * 1024) { // 5MB max
            return NextResponse.json(
                { error: 'Le fichier est trop volumineux (max 5MB)' },
                { status: 400 }
            )
        }

        if (!file.type.startsWith('image/')) {
            return NextResponse.json(
                { error: 'Le fichier doit être une image' },
                { status: 400 }
            )
        }

        // Créer le répertoire des avatars s'il n'existe pas
        const uploadsDir = join(process.cwd(), 'public', 'uploads', 'avatars')
        await mkdir(uploadsDir, { recursive: true })

        // Générer un nom de fichier unique
        const fileExtension = file.name.split('.').pop()
        const fileName = `avatar_${userId}_${Date.now()}.${fileExtension}`
        const filePath = join(uploadsDir, fileName)

        // Sauvegarder le fichier
        const bytes = await file.arrayBuffer()
        const buffer = Buffer.from(bytes)
        await writeFile(filePath, buffer)

        // Mettre à jour l'utilisateur avec le chemin de l'avatar
        const avatarUrl = `/uploads/avatars/${fileName}`

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: {
                avatar: avatarUrl,
                updatedAt: new Date()
            },
            select: {
                id: true,
                username: true,
                displayName: true,
                shortId: true,
                avatar: true,
                isOnline: true,
                lastSeen: true,
                createdAt: true,
                updatedAt: true
            }
        })

        return NextResponse.json({
            success: true,
            user: updatedUser,
            avatarUrl
        })

    } catch (error) {
        console.error('Erreur lors de la mise à jour de l\'avatar:', error)
        return NextResponse.json(
            { error: 'Erreur interne du serveur' },
            { status: 500 }
        )
    }
}

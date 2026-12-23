import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { v4 as uuidv4 } from 'uuid'
import { getAuthenticatedUserId } from '@/lib/auth'
import { detectImageFormat } from '@/lib/image-validation'

export async function POST(request: NextRequest) {
    try {
        if (!getAuthenticatedUserId(request)) {
            return NextResponse.json({ error: 'Authentification requise' }, { status: 401 })
        }

        const data = await request.formData()
        const file = data.get('image')

        if (!(file instanceof File)) {
            return NextResponse.json({ error: 'Aucun fichier fourni' }, { status: 400 })
        }

        // Vérifier la taille (max 10MB)
        const maxSize = 10 * 1024 * 1024 // 10MB
        if (file.size === 0 || file.size > maxSize) {
            return NextResponse.json({ error: 'L\'image est trop volumineuse (max 10MB)' }, { status: 400 })
        }

        const bytes = await file.arrayBuffer()
        const buffer = Buffer.from(bytes)
        const imageFormat = detectImageFormat(buffer, file.type)
        if (!imageFormat) {
            return NextResponse.json(
                { error: 'Format d’image invalide ou non pris en charge' },
                { status: 400 }
            )
        }

        // Créer un nom de fichier unique
        const fileName = `${uuidv4()}.${imageFormat.extension}`
        const uploadDir = join(process.cwd(), 'public', 'uploads', 'images')

        // Créer le dossier s'il n'existe pas
        await mkdir(uploadDir, { recursive: true })

        // Sauvegarder le fichier
        const filePath = join(uploadDir, fileName)
        await writeFile(filePath, buffer)

        // Retourner l'URL publique du fichier
        const publicUrl = `/uploads/images/${fileName}`

        return NextResponse.json({
            success: true,
            url: publicUrl,
            fileName: file.name,
            fileSize: file.size,
            mimeType: imageFormat.mimeType
        })

    } catch (error) {
        console.error('Erreur lors de l\'upload:', error)
        return NextResponse.json(
            { error: 'Erreur interne du serveur' },
            { status: 500 }
        )
    }
}

import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { v4 as uuidv4 } from 'uuid'

export async function POST(request: NextRequest) {
    try {
        const data = await request.formData()
        const file: File | null = data.get('media') as unknown as File

        if (!file) {
            return NextResponse.json({ error: 'Aucun fichier fourni' }, { status: 400 })
        }

        // Vérifier le type de fichier
        if (!file.type.startsWith('video/')) {
            return NextResponse.json({ error: 'Le fichier doit être une vidéo' }, { status: 400 })
        }

        // Vérifier la taille (max 30MB)
        const maxSize = 100 * 1024 * 1024 // 30MB
        if (file.size > maxSize) {
            return NextResponse.json({ error: 'La vidéo est trop volumineuse (max 30MB)' }, { status: 400 })
        }

        const bytes = await file.arrayBuffer()
        const buffer = Buffer.from(bytes)

        // Créer un nom de fichier unique
        const ext = file.type.split('/')[1] || 'mp4'
        const fileName = `${uuidv4()}.${ext}`
        const uploadDir = join(process.cwd(), 'public', 'uploads', 'media')

        // Créer le dossier s'il n'existe pas
        try {
            await mkdir(uploadDir, { recursive: true })
        } catch (error) { }

        // Sauvegarder le fichier
        const filePath = join(uploadDir, fileName)
        await writeFile(filePath, buffer)

        // Retourner l'URL publique du fichier
        const publicUrl = `/uploads/media/${fileName}`

        return NextResponse.json({
            success: true,
            url: publicUrl,
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type
        })
    } catch (error) {
        console.error('Erreur lors de l\'upload vidéo:', error)
        return NextResponse.json(
            { error: 'Erreur interne du serveur' },
            { status: 500 }
        )
    }
}

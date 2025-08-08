import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { v4 as uuidv4 } from 'uuid'

export async function POST(request: NextRequest) {
    try {
        const data = await request.formData()
        const file: File | null = data.get('image') as unknown as File

        if (!file) {
            return NextResponse.json({ error: 'Aucun fichier fourni' }, { status: 400 })
        }

        // Vérifier le type de fichier
        if (!file.type.startsWith('image/')) {
            return NextResponse.json({ error: 'Le fichier doit être une image' }, { status: 400 })
        }

        // Vérifier la taille (max 10MB)
        const maxSize = 10 * 1024 * 1024 // 10MB
        if (file.size > maxSize) {
            return NextResponse.json({ error: 'L\'image est trop volumineuse (max 10MB)' }, { status: 400 })
        }

        const bytes = await file.arrayBuffer()
        const buffer = Buffer.from(bytes)

        // Créer un nom de fichier unique
        const fileName = `${uuidv4()}.${file.type.split('/')[1]}`
        const uploadDir = join(process.cwd(), 'public', 'uploads', 'images')

        // Créer le dossier s'il n'existe pas
        try {
            await mkdir(uploadDir, { recursive: true })
        } catch (error) {
            // Le dossier existe déjà
        }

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
            mimeType: file.type
        })

    } catch (error) {
        console.error('Erreur lors de l\'upload:', error)
        return NextResponse.json(
            { error: 'Erreur interne du serveur' },
            { status: 500 }
        )
    }
}

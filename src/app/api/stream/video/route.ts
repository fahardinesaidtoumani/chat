import { NextRequest } from 'next/server'
import { createReadStream, statSync, existsSync } from 'fs'
import { join, basename } from 'path'

// GET /api/stream/video?file=<filename>
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const fileParam = searchParams.get('file')

        if (!fileParam) {
            return new Response(JSON.stringify({ error: 'Paramètre file manquant' }), { status: 400 })
        }

        // Empêcher la traversée de répertoires: n'accepter qu'un nom de fichier simple
        const safeFile = basename(fileParam)
        const videoPath = join(process.cwd(), 'public', 'uploads', 'media', safeFile)

        if (!existsSync(videoPath)) {
            return new Response(JSON.stringify({ error: 'Fichier non trouvé' }), { status: 404 })
        }

        const stat = statSync(videoPath)
        const fileSize = stat.size

        const range = request.headers.get('range')

        // Déterminer le Content-Type via l'extension
        const ext = safeFile.split('.').pop()?.toLowerCase()
        const mimeMap: Record<string, string> = {
            mp4: 'video/mp4',
            webm: 'video/webm',
            mov: 'video/quicktime',
            m4v: 'video/x-m4v',
            ogv: 'video/ogg',
        }
        const contentType = mimeMap[ext || ''] || 'video/mp4'

        // Si aucune Range, répondre avec 200 et flux complet (peu fréquent côté <video>)
        if (!range) {
            const headers = new Headers()
            headers.set('Content-Type', contentType)
            headers.set('Content-Length', String(fileSize))
            headers.set('Accept-Ranges', 'bytes')

            const stream = createReadStream(videoPath)
            return new Response(stream as unknown as ReadableStream, { status: 200, headers })
        }

        // Traiter la requête partielle
        const CHUNK_SIZE = 1 * 1024 * 1024 // 1MB
        const ranges = range.replace(/bytes=/, '').split('-')
        const start = parseInt(ranges[0], 10)
        const end = ranges[1] ? Math.min(parseInt(ranges[1], 10), fileSize - 1) : Math.min(start + CHUNK_SIZE - 1, fileSize - 1)

        if (isNaN(start) || isNaN(end) || start > end) {
            return new Response(JSON.stringify({ error: 'En-tête Range invalide' }), { status: 416 })
        }

        const contentLength = end - start + 1
        const headers = new Headers()
        headers.set('Content-Range', `bytes ${start}-${end}/${fileSize}`)
        headers.set('Accept-Ranges', 'bytes')
        headers.set('Content-Length', String(contentLength))
        headers.set('Content-Type', contentType)

        const stream = createReadStream(videoPath, { start, end })
        return new Response(stream as unknown as ReadableStream, { status: 206, headers })
    } catch (error) {
        console.error('Erreur streaming vidéo:', error)
        return new Response(JSON.stringify({ error: 'Erreur interne du serveur' }), { status: 500 })
    }
}



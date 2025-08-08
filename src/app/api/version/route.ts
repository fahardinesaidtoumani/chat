import { NextRequest, NextResponse } from 'next/server'
import { readFileSync } from 'fs'
import { join } from 'path'
import crypto from 'crypto'

export async function GET(request: NextRequest) {
    try {
        const isDev = process.env.NODE_ENV === 'development'

        // En développement, retourner un hash simple basé sur le timestamp
        if (isDev) {
            const devHash = Date.now().toString()
            return NextResponse.json({
                version: devHash,
                hash: devHash,
                timestamp: Date.now(),
                buildId: 'development',
                mode: 'development'
            }, {
                headers: {
                    'Cache-Control': 'no-cache, no-store, must-revalidate',
                    'Pragma': 'no-cache',
                    'Expires': '0'
                }
            })
        }

        // En production, utiliser la logique existante
        const criticalFiles = [
            'package.json',
            'next.config.js',
            'src/app/layout.tsx',
            'src/app/profile/page.tsx'
        ]

        let combinedContent = ''

        for (const file of criticalFiles) {
            try {
                const filePath = join(process.cwd(), file)
                const content = readFileSync(filePath, 'utf8')
                combinedContent += content
            } catch (error) {
                // Ignorer les fichiers qui n'existent pas
            }
        }

        // Ajouter le timestamp de build (ou utiliser BUILD_ID de Next.js)
        combinedContent += process.env.BUILD_ID || Date.now().toString()

        // Créer un hash unique
        const hash = crypto.createHash('md5').update(combinedContent).digest('hex')

        return NextResponse.json({
            version: hash,
            hash: hash,
            timestamp: Date.now(),
            buildId: process.env.BUILD_ID || 'production',
            mode: 'production'
        })

    } catch (error) {
        console.error('Erreur lors de la génération de la version:', error)
        return NextResponse.json(
            {
                version: 'error',
                hash: Date.now().toString(),
                timestamp: Date.now(),
                mode: process.env.NODE_ENV || 'unknown'
            },
            { status: 500 }
        )
    }
}

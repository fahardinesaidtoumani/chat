import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

export async function POST(request: NextRequest) {
    try {
        const formData = await request.formData();
        const file = formData.get('audio') as File;

        if (!file) {
            return NextResponse.json(
                { error: 'Aucun fichier audio fourni' },
                { status: 400 }
            );
        }

        // Vérifier le type de fichier (WebM, OGG, MP3, WAV)
        const allowedTypes = [
            'audio/webm',
            'audio/webm;codecs=opus',
            'audio/ogg',
            'audio/mpeg',
            'audio/wav',
            'audio/mp4'
        ];

        if (!allowedTypes.some(type => file.type.includes(type.split(';')[0]))) {
            return NextResponse.json(
                { error: `Type de fichier non supporté: ${file.type}` },
                { status: 400 }
            );
        }

        // Taille maximale : 10MB
        const maxSize = 10 * 1024 * 1024; // 10MB
        if (file.size > maxSize) {
            return NextResponse.json(
                { error: 'Fichier trop volumineux (max 10MB)' },
                { status: 400 }
            );
        }

        // Créer le dossier uploads/voice s'il n'existe pas
        const uploadsDir = join(process.cwd(), 'public', 'uploads', 'voice');
        if (!existsSync(uploadsDir)) {
            await mkdir(uploadsDir, { recursive: true });
        }

        // Générer un nom de fichier unique
        const timestamp = Date.now();
        const randomId = Math.random().toString(36).substring(2, 8);
        const extension = getFileExtension(file.type);
        const fileName = `voice-${timestamp}-${randomId}.${extension}`;
        const filePath = join(uploadsDir, fileName);

        // Convertir le fichier en buffer et l'écrire
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        await writeFile(filePath, buffer);

        // Calculer la durée approximative (estimation basée sur la taille)
        const estimatedDuration = estimateAudioDuration(file.size, file.type);

        // URL publique du fichier
        const fileUrl = `/uploads/voice/${fileName}`;

        console.log(`[VoiceUpload] Fichier sauvegardé: ${fileName}, taille: ${file.size} bytes, type: ${file.type}`);

        return NextResponse.json({
            success: true,
            url: fileUrl,
            fileName,
            fileSize: file.size,
            mimeType: file.type,
            duration: estimatedDuration,
            metadata: {
                fileName,
                fileSize: file.size,
                mimeType: file.type,
                duration: estimatedDuration,
                uploadedAt: new Date().toISOString()
            }
        });

    } catch (error) {
        console.error('[VoiceUpload] Erreur lors de l\'upload:', error);
        return NextResponse.json(
            { error: 'Erreur interne du serveur' },
            { status: 500 }
        );
    }
}

export async function GET() {
    return NextResponse.json({
        message: 'API d\'upload vocal - utilisez POST avec FormData',
        supportedFormats: ['webm', 'ogg', 'mp3', 'wav', 'mp4'],
        maxSize: '10MB',
        endpoint: '/api/upload/voice'
    });
}

/**
 * Détermine l'extension de fichier basée sur le type MIME
 */
function getFileExtension(mimeType: string): string {
    const typeMap: Record<string, string> = {
        'audio/webm': 'webm',
        'audio/ogg': 'ogg',
        'audio/mpeg': 'mp3',
        'audio/wav': 'wav',
        'audio/mp4': 'mp4',
        'audio/x-m4a': 'm4a'
    };

    // Extraire le type principal (enlever codecs)
    const mainType = mimeType.split(';')[0];
    return typeMap[mainType] || 'webm';
}

/**
 * Estimation approximative de la durée audio basée sur la taille
 * (Pour des codecs comme Opus dans WebM)
 */
function estimateAudioDuration(fileSize: number, mimeType: string): number {
    // Bitrates approximatifs par type de fichier (en bits par seconde)
    const bitrates: Record<string, number> = {
        'audio/webm': 32000,     // Opus ~32kbps
        'audio/ogg': 128000,     // Vorbis ~128kbps  
        'audio/mpeg': 128000,    // MP3 ~128kbps
        'audio/wav': 1411200,    // WAV ~1.4Mbps (non compressé)
        'audio/mp4': 128000      // AAC ~128kbps
    };

    const mainType = mimeType.split(';')[0];
    const bitrate = bitrates[mainType] || 32000; // Défaut: 32kbps

    // Durée = (taille en bits) / (bitrate)
    const durationSeconds = (fileSize * 8) / bitrate;

    // Arrondir à la seconde près, minimum 1 seconde
    return Math.max(1, Math.round(durationSeconds));
}

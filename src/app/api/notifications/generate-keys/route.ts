import { NextRequest, NextResponse } from 'next/server';
import webpush from 'web-push';

/**
 * Route API pour générer les clés VAPID
 * GET /api/notifications/generate-keys
 * ⚠️ Route de développement uniquement - à supprimer en production
 */

export async function GET() {
    try {
        // Vérifier si on est en développement
        if (process.env.NODE_ENV === 'production') {
            return NextResponse.json(
                { error: 'Route non disponible en production' },
                { status: 403 }
            );
        }

        const vapidKeys = webpush.generateVAPIDKeys();

        return NextResponse.json({
            success: true,
            keys: {
                publicKey: vapidKeys.publicKey,
                privateKey: vapidKeys.privateKey,
            },
            instructions: [
                'Copiez ces clés dans votre fichier .env.local :',
                `NEXT_PUBLIC_VAPID_PUBLIC_KEY=${vapidKeys.publicKey}`,
                `VAPID_PRIVATE_KEY=${vapidKeys.privateKey}`,
                'VAPID_SUBJECT=mailto:your-email@example.com',
                '',
                '⚠️ Gardez la clé privée secrète !',
                '⚠️ Supprimez cette route en production !',
            ],
        });

    } catch (error: any) {
        console.error('Erreur lors de la génération des clés VAPID:', error);
        return NextResponse.json(
            { error: 'Erreur lors de la génération des clés' },
            { status: 500 }
        );
    }
}

export async function POST() {
    return NextResponse.json(
        { error: 'Méthode non autorisée' },
        { status: 405 }
    );
}

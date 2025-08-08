import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Route API pour nettoyer les abonnements invalides
 * POST /api/notifications/cleanup
 */

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { userId } = body;

        if (!userId) {
            return NextResponse.json(
                { error: 'userId requis' },
                { status: 400 }
            );
        }

        console.log(`🧹 [Cleanup] Nettoyage des abonnements pour l'utilisateur: ${userId}`);

        // Supprimer tous les abonnements de l'utilisateur
        const deletedCount = await prisma.pushSubscription.deleteMany({
            where: {
                userId,
            },
        });

        console.log(`🧹 [Cleanup] ${deletedCount.count} abonnements supprimés pour ${userId}`);

        return NextResponse.json({
            success: true,
            message: `${deletedCount.count} abonnements supprimés`,
            deletedCount: deletedCount.count
        });

    } catch (error: any) {
        console.error('🧹 [Cleanup] Erreur lors du nettoyage:', error);
        return NextResponse.json(
            { error: 'Erreur interne du serveur' },
            { status: 500 }
        );
    }
}

export async function GET() {
    return NextResponse.json(
        { error: 'Méthode non autorisée' },
        { status: 405 }
    );
} 
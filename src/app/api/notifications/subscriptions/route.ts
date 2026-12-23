import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserId } from '@/lib/auth';

/**
 * Route API pour obtenir les informations sur les abonnements push
 * GET /api/notifications/subscriptions (authenticated session)
 */

export async function GET(request: NextRequest) {
    try {
        const userId = getAuthenticatedUserId(request);
        if (!userId) {
            return NextResponse.json(
                { error: 'Authentification requise' },
                { status: 401 }
            );
        }

        // Récupérer tous les abonnements de l'utilisateur
        const subscriptions = await prisma.pushSubscription.findMany({
            where: {
                userId,
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        // Compter les actifs
        const activeCount = subscriptions.filter(sub => sub.isActive).length;

        return NextResponse.json({
            success: true,
            count: activeCount,
            total: subscriptions.length,
            subscriptions: subscriptions.map(sub => ({
                id: sub.id,
                isActive: sub.isActive,
                createdAt: sub.createdAt.toISOString(),
            })),
        });

    } catch (error: unknown) {
        console.error('Erreur dans /api/notifications/subscriptions:', error);
        return NextResponse.json(
            { error: 'Erreur interne du serveur' },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const userId = getAuthenticatedUserId(request);
        if (!userId) {
            return NextResponse.json(
                { error: 'Authentification requise' },
                { status: 401 }
            );
        }

        // Désactiver tous les abonnements de l'utilisateur
        const result = await prisma.pushSubscription.updateMany({
            where: {
                userId,
                isActive: true,
            },
            data: {
                isActive: false,
            },
        });

        return NextResponse.json({
            success: true,
            message: `${result.count} abonnements désactivés`,
            count: result.count,
        });

    } catch (error: unknown) {
        console.error('Erreur dans DELETE /api/notifications/subscriptions:', error);
        return NextResponse.json(
            { error: 'Erreur interne du serveur' },
            { status: 500 }
        );
    }
}

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * Route API pour corriger les abonnements push non associés pour Fahardine
 * GET /api/notifications/fix-fahardine
 */

export async function GET(request: NextRequest) {
    try {
        // 1. Trouver l'utilisateur Fahardine
        const fahardine = await prisma.user.findFirst({
            where: {
                OR: [
                    { username: { contains: 'fahardine' } },
                    { displayName: { contains: 'fahardine' } }
                ]
            },
            include: {
                pushSubscriptions: true
            }
        });

        if (!fahardine) {
            return NextResponse.json(
                { error: 'Utilisateur Fahardine non trouvé' },
                { status: 404 }
            );
        }

        // 2. Trouver tous les abonnements push non associés
        const tempSubscriptions = await prisma.pushSubscription.findMany({
            where: {
                userId: 'temp-user-id'
            }
        });

        if (tempSubscriptions.length === 0) {
            return NextResponse.json({
                message: 'Aucun abonnement temporaire trouvé à corriger',
                existingSubscriptions: fahardine.pushSubscriptions.length
            });
        }

        // 3. Associer les abonnements à Fahardine
        const updatePromises = tempSubscriptions.map(subscription =>
            prisma.pushSubscription.update({
                where: { id: subscription.id },
                data: { userId: fahardine.id }
            })
        );

        const updatedSubscriptions = await Promise.all(updatePromises);

        return NextResponse.json({
            success: true,
            message: `${updatedSubscriptions.length} abonnement(s) push associé(s) à Fahardine`,
            userId: fahardine.id,
            username: fahardine.username,
            previousSubscriptions: fahardine.pushSubscriptions.length,
            newSubscriptions: updatedSubscriptions.length
        });

    } catch (error: any) {
        console.error('Erreur dans /api/notifications/fix-fahardine:', error);
        return NextResponse.json(
            { error: 'Erreur interne du serveur' },
            { status: 500 }
        );
    }
}

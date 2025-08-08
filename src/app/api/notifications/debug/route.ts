import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * API pour obtenir les statistiques des abonnements push
 * GET /api/notifications/debug
 */
export async function GET(request: NextRequest) {
    try {
        // Récupérer tous les utilisateurs avec leurs abonnements
        const users = await prisma.user.findMany({
            include: {
                pushSubscriptions: {
                    where: {
                        isActive: true
                    },
                    orderBy: {
                        createdAt: 'desc'
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        // Calculer les statistiques
        let totalActiveSubscriptions = 0;
        let usersWithSubscriptions = 0;

        const userStats = users.map(user => {
            const activeSubscriptions = user.pushSubscriptions.length;
            totalActiveSubscriptions += activeSubscriptions;

            if (activeSubscriptions > 0) {
                usersWithSubscriptions++;
            }

            return {
                id: user.id,
                username: user.username,
                shortId: user.shortId,
                isOnline: user.isOnline,
                lastSeen: user.lastSeen,
                createdAt: user.createdAt,
                subscriptions: user.pushSubscriptions.map(sub => ({
                    id: sub.id,
                    endpoint: sub.endpoint.substring(0, 50) + '...',
                    createdAt: sub.createdAt,
                    isActive: sub.isActive
                })),
                subscriptionCount: activeSubscriptions
            };
        });

        const stats = {
            totalUsers: users.length,
            usersWithSubscriptions,
            totalActiveSubscriptions,
            adoptionRate: users.length > 0 ? Math.round((usersWithSubscriptions / users.length) * 100) : 0,
            lastUpdated: new Date().toISOString()
        };

        return NextResponse.json({
            success: true,
            stats,
            users: userStats
        });

    } catch (error) {
        console.error('Erreur lors de la récupération des stats push:', error);
        return NextResponse.json(
            { error: 'Erreur interne du serveur' },
            { status: 500 }
        );
    }
}

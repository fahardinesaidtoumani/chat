import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getAuthenticatedUserId } from '@/lib/auth';

const prisma = new PrismaClient();

/**
 * Route API pour vérifier l'état des abonnements push
 * GET /api/notifications/status (authenticated session)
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

        console.log(`📊 [Status API] Vérification des abonnements pour: ${userId}`);

        // Récupérer tous les abonnements de l'utilisateur
        const subscriptions = await prisma.pushSubscription.findMany({
            where: {
                userId,
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        // Récupérer les informations de l'utilisateur
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                username: true,
                displayName: true,
                shortId: true,
                isOnline: true,
                lastSeen: true
            }
        });

        console.log(`📊 [Status API] ${subscriptions.length} abonnements trouvés pour ${userId}`);

        // Analyser les abonnements
        const activeSubscriptions = subscriptions.filter(sub => sub.isActive);
        const inactiveSubscriptions = subscriptions.filter(sub => !sub.isActive);

        // Vérifier la validité des clés
        const validSubscriptions = activeSubscriptions.filter(sub => {
            const p256dhValid = sub.p256dh && sub.p256dh.length > 50; // Clé p256dh valide
            const authValid = sub.auth && sub.auth.length > 20; // Clé auth valide
            return p256dhValid && authValid;
        });

        const invalidSubscriptions = activeSubscriptions.filter(sub => {
            const p256dhValid = sub.p256dh && sub.p256dh.length > 50;
            const authValid = sub.auth && sub.auth.length > 20;
            return !p256dhValid || !authValid;
        });

        const status = {
            userId,
            user: user ? {
                username: user.username,
                displayName: user.displayName,
                shortId: user.shortId,
                isOnline: user.isOnline,
                lastSeen: user.lastSeen
            } : null,
            totalSubscriptions: subscriptions.length,
            activeSubscriptions: activeSubscriptions.length,
            inactiveSubscriptions: inactiveSubscriptions.length,
            validSubscriptions: validSubscriptions.length,
            invalidSubscriptions: invalidSubscriptions.length,
            subscriptions: subscriptions.map(sub => ({
                id: sub.id,
                endpoint: sub.endpoint.substring(0, 50) + '...',
                p256dhLength: sub.p256dh?.length || 0,
                authLength: sub.auth?.length || 0,
                isActive: sub.isActive,
                createdAt: sub.createdAt,
                isValid: (sub.p256dh && sub.p256dh.length > 50) && (sub.auth && sub.auth.length > 20)
            }))
        };

        console.log(`📊 [Status API] Résumé pour ${userId}:`, {
            total: status.totalSubscriptions,
            active: status.activeSubscriptions,
            valid: status.validSubscriptions,
            invalid: status.invalidSubscriptions
        });

        return NextResponse.json(status);

    } catch (error: unknown) {
        console.error('📊 [Status API] Erreur:', error);
        return NextResponse.json(
            { error: 'Erreur interne du serveur' },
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
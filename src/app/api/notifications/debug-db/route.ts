import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * Route API pour diagnostiquer les données de notifications
 * GET /api/notifications/debug-db
 */

export async function GET() {
    try {
        console.log('[Debug DB] Diagnostic des données de notifications');

        // Lister tous les utilisateurs
        const users = await prisma.user.findMany({
            select: {
                id: true,
                username: true,
                displayName: true,
                createdAt: true
            }
        });

        // Lister toutes les souscriptions push
        const subscriptions = await prisma.pushSubscription.findMany({
            select: {
                id: true,
                userId: true,
                endpoint: true,
                createdAt: true
            }
        });

        // Trouver les souscriptions orphelines (sans userId ou userId vide)
        const orphanSubscriptions = await prisma.pushSubscription.findMany({
            where: {
                userId: ''
            }
        });

        // Rechercher spécifiquement fahardine
        const fahardine = await prisma.user.findFirst({
            where: {
                OR: [
                    { username: { contains: 'fahardine' } },
                    { displayName: { contains: 'fahardine' } }
                ]
            }
        });

        let fahardineSubscriptions: any[] = [];
        if (fahardine) {
            fahardineSubscriptions = await prisma.pushSubscription.findMany({
                where: { userId: fahardine.id }
            });
        }

        const diagnostic = {
            timestamp: new Date().toISOString(),
            users: {
                total: users.length,
                list: users.map(u => ({
                    id: u.id,
                    username: u.username,
                    displayName: u.displayName,
                    createdAt: u.createdAt
                }))
            },
            subscriptions: {
                total: subscriptions.length,
                orphaned: orphanSubscriptions.length,
                list: subscriptions.map(s => ({
                    id: s.id,
                    userId: s.userId,
                    endpoint: s.endpoint?.substring(0, 50) + '...',
                    createdAt: s.createdAt
                })),
                orphanedList: orphanSubscriptions.map(s => ({
                    id: s.id,
                    userId: s.userId,
                    endpoint: s.endpoint?.substring(0, 50) + '...',
                    createdAt: s.createdAt
                }))
            },
            fahardine: {
                found: !!fahardine,
                user: fahardine ? {
                    id: fahardine.id,
                    username: fahardine.username,
                    displayName: fahardine.displayName
                } : null,
                subscriptionsCount: fahardineSubscriptions.length,
                subscriptions: fahardineSubscriptions.map(s => ({
                    id: s.id,
                    endpoint: s.endpoint?.substring(0, 50) + '...'
                }))
            }
        };

        console.log('[Debug DB] Diagnostic complet:', JSON.stringify(diagnostic, null, 2));

        return NextResponse.json(diagnostic);

    } catch (error: any) {
        console.error('[Debug DB] Erreur lors du diagnostic:', error);

        return NextResponse.json(
            {
                error: 'Erreur lors du diagnostic',
                details: error instanceof Error ? error.message : String(error)
            },
            { status: 500 }
        );
    }
}

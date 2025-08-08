import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * Route API pour nettoyer et réinitialiser les abonnements push
 * POST /api/notifications/reset
 */

export async function POST(request: NextRequest) {
    try {
        console.log('[Reset] Début du nettoyage des abonnements push');

        // Supprimer tous les abonnements existants
        const deletedCount = await prisma.pushSubscription.deleteMany({});

        console.log(`[Reset] ${deletedCount.count} abonnements supprimés`);

        return NextResponse.json({
            success: true,
            message: 'Tous les abonnements push ont été supprimés',
            deletedCount: deletedCount.count,
            instruction: `
Pour réinitialiser complètement :
1. Ouvrez la console du navigateur
2. Exécutez ce code :

navigator.serviceWorker.getRegistrations().then(registrations => {
    registrations.forEach(reg => reg.unregister());
    localStorage.clear();
    sessionStorage.clear();
    console.log('✅ Nettoyage terminé - rechargez la page');
});

3. Rechargez la page
4. Réactivez les notifications
            `
        });

    } catch (error: any) {
        console.error('[Reset] Erreur lors du nettoyage:', error);
        return NextResponse.json(
            {
                error: 'Erreur lors du nettoyage',
                details: error.message
            },
            { status: 500 }
        );
    }
}

export async function GET() {
    return NextResponse.json(
        { message: 'Utilisez POST pour réinitialiser' },
        { status: 405 }
    );
}

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * Route API pour nettoyer les souscriptions push invalides
 * POST /api/notifications/cleanup-invalid
 */

export async function POST() {
    try {
        console.log('[Cleanup] Nettoyage des souscriptions push invalides');

        // Récupérer toutes les souscriptions
        const allSubscriptions = await prisma.pushSubscription.findMany();
        console.log(`[Cleanup] ${allSubscriptions.length} souscriptions trouvées`);

        const invalidSubscriptions = [];
        const validSubscriptions = [];

        for (const sub of allSubscriptions) {
            let isValid = true;
            const issues = [];

            // Vérifier la longueur de p256dh (doit être 65 bytes en base64)
            if (!sub.p256dh || sub.p256dh.length !== 87) { // 65 bytes en base64 = 87 caractères
                isValid = false;
                issues.push(`p256dh invalide (longueur: ${sub.p256dh?.length || 0}, attendu: 87)`);
            }

            // Vérifier la longueur de auth (doit être 16 bytes en base64)
            if (!sub.auth || sub.auth.length !== 24) { // 16 bytes en base64 = 24 caractères
                isValid = false;
                issues.push(`auth invalide (longueur: ${sub.auth?.length || 0}, attendu: 24)`);
            }

            // Vérifier l'endpoint
            if (!sub.endpoint || !sub.endpoint.startsWith('https://')) {
                isValid = false;
                issues.push('endpoint invalide');
            }

            if (isValid) {
                validSubscriptions.push(sub);
            } else {
                invalidSubscriptions.push({
                    ...sub,
                    issues
                });
            }
        }

        console.log(`[Cleanup] ${validSubscriptions.length} souscriptions valides, ${invalidSubscriptions.length} invalides`);

        // Supprimer les souscriptions invalides
        const deletedIds = [];
        for (const invalid of invalidSubscriptions) {
            try {
                await prisma.pushSubscription.delete({
                    where: { id: invalid.id }
                });
                deletedIds.push(invalid.id);
                console.log(`[Cleanup] Supprimée: ${invalid.id} - Issues: ${invalid.issues.join(', ')}`);
            } catch (error) {
                console.error(`[Cleanup] Erreur suppression ${invalid.id}:`, error);
            }
        }

        return NextResponse.json({
            message: 'Nettoyage terminé',
            summary: {
                total: allSubscriptions.length,
                valid: validSubscriptions.length,
                invalid: invalidSubscriptions.length,
                deleted: deletedIds.length
            },
            invalidSubscriptions: invalidSubscriptions.map(s => ({
                id: s.id,
                userId: s.userId,
                issues: s.issues,
                endpoint: s.endpoint?.substring(0, 50) + '...'
            })),
            deletedIds
        });

    } catch (error: any) {
        console.error('[Cleanup] Erreur lors du nettoyage:', error);

        return NextResponse.json(
            {
                error: 'Erreur lors du nettoyage',
                details: error instanceof Error ? error.message : String(error)
            },
            { status: 500 }
        );
    }
}

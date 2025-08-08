import { NextRequest, NextResponse } from 'next/server';

/**
 * Route API pour tester une notification locale côté client
 * POST /api/notifications/test-local
 */

export async function POST(request: NextRequest) {
    // Cette API retourne juste un script à exécuter côté client
    const testScript = `
// Test de notification locale côté client
async function testLocalNotification() {
    console.log('🧪 Test de notification locale');
    
    // Vérifier les permissions
    console.log('Permission:', Notification.permission);
    
    if (Notification.permission === 'granted') {
        try {
            // Créer une notification locale
            const notification = new Notification('🧪 Test Local', {
                body: 'Cette notification est créée côté client',
                icon: '/icons/icon-192x192.png',
                tag: 'test-local',
                requireInteraction: false
            });
            
            notification.onclick = () => {
                console.log('Notification cliquée !');
                notification.close();
            };
            
            console.log('✅ Notification locale créée');
            return true;
        } catch (error) {
            console.error('❌ Erreur notification locale:', error);
            return false;
        }
    } else {
        console.error('❌ Permission refusée');
        return false;
    }
}

// Exécuter le test
testLocalNotification();
    `;

    return NextResponse.json({
        message: 'Test de notification locale',
        instruction: 'Copiez et collez ce script dans la console de votre navigateur',
        script: testScript.trim()
    });
}

export async function GET() {
    return NextResponse.json(
        { error: 'Utilisez POST' },
        { status: 405 }
    );
}

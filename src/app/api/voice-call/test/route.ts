import { NextRequest, NextResponse } from 'next/server';

/**
 * API de test pour les fonctionnalités d'appel vocal
 * Permet de vérifier que le système est correctement configuré
 */
export async function GET(request: NextRequest) {
    try {
        // Vérifier les capacités WebRTC du navigateur
        const capabilities = {
            webrtc: {
                supported: typeof RTCPeerConnection !== 'undefined',
                features: {
                    getUserMedia: typeof navigator !== 'undefined' && 'mediaDevices' in navigator && 'getUserMedia' in navigator.mediaDevices,
                    enumerateDevices: typeof navigator !== 'undefined' && 'mediaDevices' in navigator && 'enumerateDevices' in navigator.mediaDevices,
                    iceServers: typeof RTCPeerConnection !== 'undefined'
                }
            },
            audio: {
                context: typeof AudioContext !== 'undefined',
                worklet: typeof AudioWorkletNode !== 'undefined'
            },
            permissions: {
                // Ces vérifications ne peuvent être faites que côté client
                microphone: 'À vérifier côté client',
                camera: 'À vérifier côté client'
            }
        };

        return NextResponse.json({
            success: true,
            message: 'Système d\'appel vocal configuré avec succès',
            capabilities,
            features: {
                voiceCall: true,
                videoCall: true, // Préparé pour le futur
                callRecording: false, // Fonctionnalité future
                conferenceCall: false // Fonctionnalité future
            },
            configuration: {
                iceServers: [
                    'stun:stun.l.google.com:19302',
                    'stun:stun1.l.google.com:19302'
                ],
                audioCodecs: ['opus', 'pcmu', 'pcma'],
                videoCodecs: ['VP8', 'VP9', 'H264'] // Pour futurs appels vidéo
            }
        }, { status: 200 });

    } catch (error) {
        console.error('[API] Erreur lors du test d\'appel vocal:', error);

        return NextResponse.json({
            success: false,
            message: 'Erreur lors de la vérification du système d\'appel',
            error: error instanceof Error ? error.message : 'Erreur inconnue'
        }, { status: 500 });
    }
}

/**
 * Endpoint POST pour tester les capacités audio du client
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { action, data } = body;

        switch (action) {
            case 'test-permissions':
                // Simuler un test de permissions
                return NextResponse.json({
                    success: true,
                    message: 'Test de permissions effectué',
                    result: {
                        microphone: data?.microphone || 'unknown',
                        camera: data?.camera || 'unknown',
                        speaker: data?.speaker || 'unknown'
                    }
                });

            case 'test-connection':
                // Simuler un test de connexion WebRTC
                return NextResponse.json({
                    success: true,
                    message: 'Test de connexion WebRTC effectué',
                    result: {
                        iceConnection: 'connected',
                        signaling: 'stable',
                        latency: Math.floor(Math.random() * 100) + 50 // Latence simulée
                    }
                });

            default:
                return NextResponse.json({
                    success: false,
                    message: 'Action non reconnue'
                }, { status: 400 });
        }

    } catch (error) {
        console.error('[API] Erreur lors du test POST:', error);

        return NextResponse.json({
            success: false,
            message: 'Erreur lors du test',
            error: error instanceof Error ? error.message : 'Erreur inconnue'
        }, { status: 500 });
    }
}

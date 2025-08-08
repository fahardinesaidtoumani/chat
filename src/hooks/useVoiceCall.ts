'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { useSocket } from './useSocket';
import { useAuthStore } from '@/stores/auth';
import { CallState, User, CallInitiation } from '@/types';

// Configuration WebRTC avec serveurs STUN/TURN
// TURN est essentiel pour traverser certains NAT/4G/Wi‑Fi d'entreprise (notamment PC ↔ mobile)
const buildIceServers = (): RTCIceServer[] => {
    const defaults: RTCIceServer[] = [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun.cloudflare.com:3478' },
        { urls: 'stun:openrelay.metered.ca:80' }
    ];

    const turnUrlsEnv = (process.env.NEXT_PUBLIC_TURN_URLS || '').split(',').map(u => u.trim()).filter(Boolean);
    const turnUsername = process.env.NEXT_PUBLIC_TURN_USERNAME || undefined;
    const turnCredential = process.env.NEXT_PUBLIC_TURN_CREDENTIAL || undefined;

    if (turnUrlsEnv.length > 0) {
        defaults.push({ urls: turnUrlsEnv, username: turnUsername, credential: turnCredential });
    }

    return defaults;
};

const ICE_SERVERS = buildIceServers();

export function useVoiceCall() {
    const { socket } = useSocket();
    const { user } = useAuthStore();

    const [currentCall, setCurrentCall] = useState<CallState | null>(null);
    const [incomingCall, setIncomingCall] = useState<CallInitiation | null>(null);

    // Ajouter un debug log pour suivre les changements d'état
    useEffect(() => {
        console.log('[VoiceCall Hook] currentCall changed:', {
            exists: !!currentCall,
            status: currentCall?.status,
            isActive: currentCall?.isActive,
            callId: currentCall?.callId
        });
    }, [currentCall]);

    const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
    const localStreamRef = useRef<MediaStream | null>(null);
    const remoteStreamRef = useRef<MediaStream | null>(null);
    const callTimerRef = useRef<NodeJS.Timeout | null>(null);
    const isFrontCameraRef = useRef<boolean>(true);

    // Générer un ID unique pour l'appel
    const generateCallId = () => `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Démarrer le timer de durée d'appel
    const startCallTimer = useCallback(() => {
        console.log('[VoiceCall] Démarrage du timer d\'appel');

        if (callTimerRef.current) {
            clearInterval(callTimerRef.current);
            console.log('[VoiceCall] Timer précédent nettoyé');
        }

        callTimerRef.current = setInterval(() => {
            setCurrentCall(prev => {
                if (!prev || prev.status !== 'connected') {
                    console.log('[VoiceCall] Timer ignoré - pas d\'appel connecté');
                    return prev;
                }

                const newDuration = prev.duration + 1;
                console.log(`[VoiceCall] Timer: ${newDuration}s`);

                return {
                    ...prev,
                    duration: newDuration
                };
            });
        }, 1000);

        console.log('[VoiceCall] Timer d\'appel démarré');
    }, []);

    // Arrêter le timer
    const stopCallTimer = useCallback(() => {
        if (callTimerRef.current) {
            clearInterval(callTimerRef.current);
            callTimerRef.current = null;
        }
    }, []);

    // Nettoyer les ressources
    const cleanupCall = useCallback(() => {
        console.log('[VoiceCall] Nettoyage des ressources');

        // Arrêter les streams locaux
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach(track => track.stop());
            localStreamRef.current = null;
        }

        // Fermer la connection peer
        if (peerConnectionRef.current) {
            peerConnectionRef.current.close();
            peerConnectionRef.current = null;
        }

        stopCallTimer();
        setCurrentCall(null);
        setIncomingCall(null);
    }, [stopCallTimer]);

    // Diagnostic audio
    const diagAudioStreams = useCallback(() => {
        console.log('===== DIAGNOSTIC AUDIO STREAMS =====');

        // Vérifier le stream local
        if (localStreamRef.current) {
            const audioTracks = localStreamRef.current.getAudioTracks();
            console.log(`[DIAG] Stream local: ${audioTracks.length} pistes audio`);
            audioTracks.forEach((track, i) => {
                console.log(`[DIAG] Piste audio locale ${i}: enabled=${track.enabled}, muted=${track.muted}, readyState=${track.readyState}`);

                // Essayer de réactiver la piste si elle est désactivée
                if (!track.enabled) {
                    track.enabled = true;
                    console.log(`[DIAG] Réactivation de la piste audio locale`);
                }
            });
        } else {
            console.log(`[DIAG] Pas de stream local`);
        }

        // Vérifier le stream distant
        if (remoteStreamRef.current) {
            const audioTracks = remoteStreamRef.current.getAudioTracks();
            console.log(`[DIAG] Stream distant: ${audioTracks.length} pistes audio`);
            audioTracks.forEach((track, i) => {
                console.log(`[DIAG] Piste audio distante ${i}: enabled=${track.enabled}, muted=${track.muted}, readyState=${track.readyState}`);

                // Essayer de réactiver la piste si elle est désactivée
                if (!track.enabled) {
                    track.enabled = true;
                    console.log(`[DIAG] Réactivation de la piste audio distante`);
                }
            });
        } else {
            console.log(`[DIAG] Pas de stream distant`);
        }

        // Vérifier la connexion peer
        if (peerConnectionRef.current) {
            console.log(`[DIAG] Peer Connection: connectionState=${peerConnectionRef.current.connectionState}, iceConnectionState=${peerConnectionRef.current.iceConnectionState}, signalingState=${peerConnectionRef.current.signalingState}`);

            // Vérifier les transceivers
            const transceivers = peerConnectionRef.current.getTransceivers();
            console.log(`[DIAG] ${transceivers.length} transceivers`);
            transceivers.forEach((transceiver, i) => {
                console.log(`[DIAG] Transceiver ${i}: direction=${transceiver.direction}, currentDirection=${transceiver.currentDirection}, mid=${transceiver.mid}`);
                console.log(`[DIAG] Sender: track=${transceiver.sender.track ? transceiver.sender.track.kind : 'null'}`);
                console.log(`[DIAG] Receiver: track=${transceiver.receiver.track ? transceiver.receiver.track.kind : 'null'}`);
            });
        } else {
            console.log(`[DIAG] Pas de connexion peer`);
        }

        console.log('===== FIN DIAGNOSTIC =====');
    }, []);

    // Créer une connection peer
    const createPeerConnection = useCallback(() => {
        console.log('[VoiceCall] Création de la connection peer');

        const peerConnection = new RTCPeerConnection({
            iceServers: ICE_SERVERS,
            // Paramètres avancés pour améliorer la fiabilité audio
            iceTransportPolicy: 'all',
            bundlePolicy: 'max-bundle',
            rtcpMuxPolicy: 'require',
            // Options avancées
            iceCandidatePoolSize: 10
        } as RTCConfiguration);

        // Gérer les candidats ICE
        peerConnection.onicecandidate = (event) => {
            if (event.candidate && currentCall && socket) {
                // Analyse du type de candidat (host/srflx/relay)
                let candidateType = 'unknown';
                try {
                    const raw = event.candidate.candidate || '';
                    const match = raw.match(/ typ (\w+)/);
                    if (match && match[1]) candidateType = match[1];
                } catch { }
                console.log('[VoiceCall] Envoi d\'un candidat ICE', { type: candidateType });
                socket.emit('call:ice-candidate', {
                    callId: currentCall.callId,
                    conversationId: currentCall.conversationId,
                    from: user!.id,
                    to: currentCall.isIncoming ? currentCall.participants.caller.id : currentCall.participants.recipient.id,
                    candidate: event.candidate.toJSON()
                });
            } else if (!event.candidate) {
                console.log('[VoiceCall] Fin de collecte des candidats ICE');
            }
        };

        peerConnection.onicecandidateerror = (event: any) => {
            console.error('[VoiceCall] Erreur ICE candidate:', {
                errorCode: event?.errorCode,
                errorText: event?.errorText
            });
        };

        // Renégociation si de nouveaux médias sont ajoutés (ex: vidéo activée)
        peerConnection.onnegotiationneeded = async () => {
            try {
                if (!currentCall || !socket || !user) return;
                console.log('[VoiceCall] Renégociation nécessaire - création d\'une nouvelle offre');
                const wantVideo = (currentCall.type === 'video') || ((localStreamRef.current?.getVideoTracks()?.length || 0) > 0);
                const offer = await peerConnection.createOffer({
                    offerToReceiveAudio: true,
                    offerToReceiveVideo: wantVideo
                } as RTCOfferOptions);
                await peerConnection.setLocalDescription(offer);
                socket.emit('call:offer', {
                    callId: currentCall.callId,
                    conversationId: currentCall.conversationId,
                    from: user.id,
                    to: currentCall.isIncoming ? currentCall.participants.caller.id : currentCall.participants.recipient.id,
                    type: wantVideo ? 'video' : 'voice',
                    offer
                });
            } catch (e) {
                console.error('[VoiceCall] Échec de la renégociation:', e);
            }
        };

        // Gérer le stream distant
        peerConnection.ontrack = (event) => {
            console.log('[VoiceCall] Stream distant reçu');
            const [remoteStream] = event.streams;
            remoteStreamRef.current = remoteStream;

            // Vérifier les pistes audio reçues
            console.log('[VoiceCall] Stream distant: audio =',
                remoteStream.getAudioTracks().length,
                'video =',
                remoteStream.getVideoTracks().length);

            if (remoteStream.getAudioTracks().length === 0) {
                console.warn('[VoiceCall] ATTENTION: Le stream distant n\'a pas de piste audio!');
            } else {
                // S'assurer que la piste audio est activée
                remoteStream.getAudioTracks().forEach(track => {
                    if (!track.enabled) {
                        console.log('[VoiceCall] Activation de la piste audio distante');
                        track.enabled = true;
                    }

                    // Note: track.muted est en lecture seule, on ne peut pas la modifier
                    console.log('[VoiceCall] Configuration de la piste audio distante: enabled=', track.enabled, 'muted=', track.muted);
                });
            }

            // Mise à jour cruciale de l'état avec le stream distant
            setCurrentCall(prev => {
                if (!prev) return prev;
                console.log('[VoiceCall] Mise à jour du currentCall avec le stream distant');
                const updated = {
                    ...prev,
                    remoteStream: remoteStream
                };

                // Log pour vérifier la mise à jour
                console.log('[VoiceCall] Nouvel état currentCall:', {
                    hasRemoteStream: !!updated.remoteStream,
                    remoteStreamTracks: updated.remoteStream?.getTracks().length || 0
                });

                return updated;
            });

            // Test de lecture audio immédiat si possible
            setTimeout(() => {
                if (remoteStream && remoteStream.getAudioTracks().length > 0) {
                    console.log('[VoiceCall] Test de lecture du stream distant...');
                    // Créer un élément audio temporaire pour tester
                    const testAudio = document.createElement('audio');
                    testAudio.srcObject = remoteStream;
                    testAudio.autoplay = true;
                    testAudio.muted = false;
                    testAudio.volume = 1.0;

                    testAudio.play().then(() => {
                        console.log('[VoiceCall] Test de lecture audio réussi');

                        // Diagnostic détaillé de l'audio
                        console.log('[VoiceCall] Diagnostic audio:', {
                            volume: testAudio.volume,
                            muted: testAudio.muted,
                            paused: testAudio.paused,
                            readyState: testAudio.readyState,
                            networkState: testAudio.networkState,
                            audioTracks: remoteStream.getAudioTracks().length,
                            trackEnabled: remoteStream.getAudioTracks()[0]?.enabled,
                            trackMuted: remoteStream.getAudioTracks()[0]?.muted
                        });

                        // Nettoyer l'élément test après un court délai
                        setTimeout(() => {
                            testAudio.remove();
                        }, 1000);
                    }).catch(e => {
                        console.error('[VoiceCall] Échec du test de lecture audio:', e);
                        testAudio.remove();
                    });
                }
            }, 500);
        };

        // Gérer les changements de connexion
        peerConnection.onconnectionstatechange = () => {
            console.log('[VoiceCall] État de connexion:', peerConnection.connectionState);

            if (peerConnection.connectionState === 'connected') {
                setCurrentCall(prev => {
                    if (!prev) return prev;
                    return {
                        ...prev,
                        status: 'connected',
                        startTime: new Date()
                    };
                });
                startCallTimer();

                // Exécuter le diagnostic audio à la connexion
                setTimeout(() => {
                    diagAudioStreams();
                }, 1000);
                // Journaliser la paire de candidats sélectionnée (host/srflx/relay)
                if (typeof peerConnection.getStats === 'function') {
                    peerConnection.getStats().then((report: any) => {
                        report.forEach((stat: any) => {
                            if (stat.type === 'candidate-pair' && (stat.nominated || stat.selected)) {
                                const local = report.get?.(stat.localCandidateId);
                                const remote = report.get?.(stat.remoteCandidateId);
                                console.log('[VoiceCall] Paire de candidats sélectionnée:', {
                                    localType: local?.candidateType,
                                    remoteType: remote?.candidateType
                                });
                            }
                        });
                    }).catch(() => { });
                }
            } else if (peerConnection.connectionState === 'disconnected') {
                // Attendre plus longtemps avant de terminer l'appel en cas de déconnexion temporaire
                console.log('[VoiceCall] Connexion déconnectée, attente de reconnexion...');
                setTimeout(() => {
                    // Vérifier l'état ICE aussi pour une détection plus intelligente
                    const iceState = peerConnection.iceConnectionState;
                    const connectionState = peerConnection.connectionState;

                    console.log('[VoiceCall] États de connexion après délai:', { connectionState, iceState });

                    // Ne terminer que si vraiment déconnecté
                    if (connectionState === 'disconnected' &&
                        !['checking', 'connected', 'completed'].includes(iceState)) {
                        console.log('[VoiceCall] Reconnexion échouée, fin de l\'appel');
                        endCall();
                    } else {
                        console.log('[VoiceCall] Connexion en cours de récupération, maintien de l\'appel...');
                    }
                }, 15000); // Attendre 15 secondes au lieu de 5
            } else if (['failed', 'closed'].includes(peerConnection.connectionState)) {
                console.log('[VoiceCall] Connexion échouée ou fermée, fin de l\'appel');
                endCall();
            }
        };

        // Gérer les changements d'état ICE pour plus de robustesse
        peerConnection.oniceconnectionstatechange = () => {
            const iceState = peerConnection.iceConnectionState;
            console.log('[VoiceCall] État ICE:', iceState);

            if (iceState === 'failed') {
                console.log('[VoiceCall] ICE failed, tentative de redémarrage...');
                // Tentative de redémarrage ICE
                peerConnection.restartIce();
            } else if (iceState === 'disconnected') {
                console.log('[VoiceCall] ICE disconnected, attente de reconnexion ICE...');
                // Attendre que l'ICE se reconnecte automatiquement
            } else if (iceState === 'connected' || iceState === 'completed') {
                console.log('[VoiceCall] ICE reconnecté avec succès');
            }
        };

        peerConnection.onicegatheringstatechange = () => {
            console.log('[VoiceCall] État de collecte ICE:', peerConnection.iceGatheringState);
        };

        peerConnectionRef.current = peerConnection;
        return peerConnection;
    }, [currentCall, socket, user, startCallTimer]);

    // Obtenir le stream audio local
    const getLocalStream = useCallback(async (type: 'voice' | 'video' = 'voice') => {
        try {
            console.log('[VoiceCall] Demande d\'accès au microphone/caméra');

            // Détection simple mobile pour assouplir certaines contraintes
            const isMobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

            // Contraintes audio améliorées pour garantir une bonne qualité, sans forcer des valeurs parfois non supportées sur mobile
            const constraints: MediaStreamConstraints = {
                audio: {
                    echoCancellation: { ideal: true },
                    noiseSuppression: { ideal: true },
                    autoGainControl: { ideal: true },
                    ...(isMobile ? {} : {
                        channelCount: 1,
                        sampleRate: 48000,
                        sampleSize: 16
                    })
                },
                video: type === 'video' ? {
                    width: { ideal: 640 },
                    height: { ideal: 480 },
                    frameRate: { ideal: 30 }
                } : false
            };

            console.log('[VoiceCall] Contraintes audio:', constraints.audio);
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            localStreamRef.current = stream;

            // Vérifier que le stream a bien des pistes audio
            const audioTracks = stream.getAudioTracks();
            if (audioTracks.length === 0) {
                console.error('[VoiceCall] ERREUR: Aucune piste audio n\'a été obtenue!');
                throw new Error('Impossible d\'accéder au microphone - aucune piste audio obtenue');
            }

            console.log(`[VoiceCall] Stream local obtenu avec ${audioTracks.length} piste(s) audio et ${stream.getVideoTracks().length} piste(s) vidéo`);

            // Vérifier que la piste audio est active
            if (!audioTracks[0].enabled) {
                console.warn('[VoiceCall] La piste audio est désactivée, activation en cours...');
                audioTracks[0].enabled = true;
            }
            return stream;
        } catch (error) {
            console.error('[VoiceCall] Erreur d\'accès au media:', error);
            throw new Error('Impossible d\'accéder au microphone/caméra');
        }
    }, []);

    // Initier un appel
    const initiateCall = useCallback(async (
        conversationId: string,
        recipient: User,
        type: 'voice' | 'video' = 'voice'
    ) => {
        if (!socket || !user) {
            throw new Error('Socket non connecté ou utilisateur non authentifié');
        }

        try {
            console.log('[VoiceCall] Initiation d\'un appel:', { recipient: recipient.username, type });

            const callId = generateCallId();
            const callData: CallInitiation = {
                callId,
                conversationId,
                from: user,
                to: recipient,
                type
            };

            // Créer l'état de l'appel
            const callState: CallState = {
                callId,
                isActive: true,
                status: 'calling',
                type,
                isIncoming: false,
                conversationId,
                participants: {
                    caller: user,
                    recipient
                },
                isMuted: false,
                isVideoEnabled: type === 'video',
                duration: 0
            };

            setCurrentCall(callState);

            // Debug temporaire
            console.log('[VoiceCall] CallState créé pour l\'appelant:', {
                callId,
                status: 'calling',
                isActive: true,
                isIncoming: false
            });

            // Obtenir le stream local
            const localStream = await getLocalStream(type);
            setCurrentCall(prev => prev ? { ...prev, localStream } : null);

            // Envoyer l'initiation d'appel
            socket.emit('call:initiate', callData);

            console.log('[VoiceCall] 📤 Appel initié avec succès - Événement envoyé:', {
                callId,
                recipient: recipient.username,
                type,
                socketConnected: socket.connected
            });
        } catch (error) {
            console.error('[VoiceCall] Erreur lors de l\'initiation:', error);
            cleanupCall();
            throw error;
        }
    }, [socket, user, getLocalStream, cleanupCall]);

    // Accepter un appel entrant
    const acceptCall = useCallback(async () => {
        if (!incomingCall || !socket || !user) return;

        try {
            console.log('[VoiceCall] Acceptation de l\'appel entrant');

            // Obtenir le stream local AVANT de créer l'état d'appel
            console.log('[VoiceCall] Obtention du stream local pour le destinataire');
            const localStream = await getLocalStream(incomingCall.type);
            localStreamRef.current = localStream;

            // Vérifier que le stream a bien des tracks audio
            console.log('[VoiceCall] Stream local du destinataire: audio =', localStream.getAudioTracks().length, 'video =', localStream.getVideoTracks().length);

            // Créer l'état de l'appel
            const callState: CallState = {
                callId: incomingCall.callId,
                isActive: true,
                status: 'ringing',
                type: incomingCall.type,
                isIncoming: true,
                conversationId: incomingCall.conversationId,
                participants: {
                    caller: incomingCall.from,
                    recipient: user
                },
                isMuted: false,
                isVideoEnabled: incomingCall.type === 'video',
                duration: 0,
                localStream
            };

            setCurrentCall(callState);
            setIncomingCall(null);

            // Attendre un peu pour s'assurer que le stream est bien configuré
            await new Promise(resolve => setTimeout(resolve, 300));

            // Confirmer l'acceptation
            socket.emit('call:accept', {
                callId: incomingCall.callId,
                from: user.id
            });

            console.log('[VoiceCall] Appel accepté avec stream local prêt');
        } catch (error) {
            console.error('[VoiceCall] Erreur lors de l\'acceptation:', error);
            rejectCall();
        }
    }, [incomingCall, socket, user, getLocalStream]);

    // Rejeter un appel
    const rejectCall = useCallback(() => {
        if (!incomingCall || !socket || !user) return;

        console.log('[VoiceCall] Rejet de l\'appel entrant');

        socket.emit('call:reject', {
            callId: incomingCall.callId,
            from: user.id,
            reason: 'rejected'
        });

        setIncomingCall(null);
    }, [incomingCall, socket, user]);

    // Terminer un appel
    const endCall = useCallback(() => {
        if (!currentCall || !socket || !user) return;

        console.log('[VoiceCall] Fin de l\'appel');

        const duration = currentCall.duration;

        socket.emit('call:end', {
            callId: currentCall.callId,
            from: user.id,
            duration
        });

        cleanupCall();
    }, [currentCall, socket, user, cleanupCall]);

    // Muter/démuter
    const toggleMute = useCallback(() => {
        if (!currentCall || !localStreamRef.current) return;

        const audioTrack = localStreamRef.current.getAudioTracks()[0];
        if (audioTrack) {
            audioTrack.enabled = !audioTrack.enabled;
            const isMuted = !audioTrack.enabled;

            setCurrentCall(prev => prev ? { ...prev, isMuted } : null);

            if (socket && user) {
                socket.emit('call:mute', {
                    callId: currentCall.callId,
                    from: user.id,
                    isMuted
                });
            }

            console.log('[VoiceCall] Mute toggle:', isMuted);
        }
    }, [currentCall, socket, user]);

    // Activer/désactiver la vidéo locale pendant un appel vidéo
    const toggleVideo = useCallback(async () => {
        if (!currentCall || currentCall.type !== 'video') return;

        // Si pas de stream local, tenter de le récupérer en mode vidéo
        if (!localStreamRef.current) {
            try {
                const stream = await getLocalStream('video');
                localStreamRef.current = stream;
                setCurrentCall(prev => prev ? { ...prev, localStream: stream } : null);
                isFrontCameraRef.current = true;
            } catch (e) {
                console.error('[VoiceCall] Impossible d\'obtenir le stream local vidéo:', e);
                return;
            }
        }

        const videoTracks = localStreamRef.current.getVideoTracks();
        // Si aucune piste vidéo, essayer d\'en ajouter
        if (videoTracks.length === 0) {
            try {
                const newStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
                const [newVideo] = newStream.getVideoTracks();
                if (newVideo && peerConnectionRef.current) {
                    // Chercher un sender vidéo existant
                    const sender = peerConnectionRef.current.getSenders().find(s => s.track?.kind === 'video');
                    if (sender) {
                        await sender.replaceTrack(newVideo);
                    } else {
                        peerConnectionRef.current.addTrack(newVideo, localStreamRef.current);
                    }
                    localStreamRef.current.addTrack(newVideo);
                    isFrontCameraRef.current = true;
                }
            } catch (e) {
                console.error('[VoiceCall] Ajout de piste vidéo échoué:', e);
                return;
            }
        } else {
            // Basculer l'état enabled de la première piste vidéo
            const track = videoTracks[0];
            track.enabled = !track.enabled;
        }

        const isVideoEnabled = localStreamRef.current.getVideoTracks()[0]?.enabled ?? false;
        setCurrentCall(prev => prev ? { ...prev, isVideoEnabled } : null);

        if (socket && user) {
            socket.emit('call:video-toggle', {
                callId: currentCall.callId,
                from: user.id,
                isVideoEnabled
            });
        }
    }, [currentCall, socket, user, getLocalStream]);

    // Basculer entre caméra avant/arrière sur mobile (ou autre source vidéo)
    const flipCamera = useCallback(async () => {
        if (!currentCall || currentCall.type !== 'video') return;
        if (!peerConnectionRef.current) return;

        const wantFacing = isFrontCameraRef.current ? 'environment' : 'user';

        try {
            // Essayer d'abord par facingMode
            const flipStream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: wantFacing } },
                audio: false
            });
            const [newVideo] = flipStream.getVideoTracks();
            if (!newVideo) return;

            // Remplacer la piste vidéo envoyée
            const sender = peerConnectionRef.current.getSenders().find(s => s.track?.kind === 'video');
            const oldTrack = localStreamRef.current?.getVideoTracks()[0];
            if (sender) {
                await sender.replaceTrack(newVideo);
            } else if (localStreamRef.current) {
                peerConnectionRef.current.addTrack(newVideo, localStreamRef.current);
            }

            // Mettre à jour le localStream
            if (localStreamRef.current) {
                if (oldTrack) {
                    localStreamRef.current.removeTrack(oldTrack);
                    oldTrack.stop();
                }
                localStreamRef.current.addTrack(newVideo);
            }

            isFrontCameraRef.current = !isFrontCameraRef.current;
            setCurrentCall(prev => prev ? { ...prev, isVideoEnabled: true } : prev);
        } catch (err) {
            console.warn('[VoiceCall] flipCamera via facingMode a échoué, tentative via enumerateDevices', err);

            try {
                const devices = await navigator.mediaDevices.enumerateDevices();
                const videoInputs = devices.filter(d => d.kind === 'videoinput');
                if (videoInputs.length < 2) return; // rien à basculer

                const currentLabel = localStreamRef.current?.getVideoTracks()[0]?.label || '';
                const currentIndex = videoInputs.findIndex(d => currentLabel && currentLabel.includes(d.label));
                const next = videoInputs[(currentIndex + 1) % videoInputs.length];

                const flipStream = await navigator.mediaDevices.getUserMedia({ video: { deviceId: next.deviceId }, audio: false });
                const [newVideo] = flipStream.getVideoTracks();
                if (!newVideo) return;

                const sender = peerConnectionRef.current.getSenders().find(s => s.track?.kind === 'video');
                const oldTrack = localStreamRef.current?.getVideoTracks()[0];
                if (sender) {
                    await sender.replaceTrack(newVideo);
                } else if (localStreamRef.current) {
                    peerConnectionRef.current.addTrack(newVideo, localStreamRef.current);
                }
                if (localStreamRef.current) {
                    if (oldTrack) {
                        localStreamRef.current.removeTrack(oldTrack);
                        oldTrack.stop();
                    }
                    localStreamRef.current.addTrack(newVideo);
                }
                setCurrentCall(prev => prev ? { ...prev, isVideoEnabled: true } : prev);
            } catch (e2) {
                console.error('[VoiceCall] flipCamera a échoué:', e2);
            }
        }
    }, [currentCall]);

    // Formater la durée
    const formatDuration = useCallback((seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }, []);

    // Écouter les événements socket
    useEffect(() => {
        if (!socket) return;

        // Appel entrant
        const handleIncomingCall = (callData: CallInitiation) => {
            console.log('[VoiceCall] 🎯 APPEL ENTRANT REÇU:', {
                callId: callData.callId,
                from: callData.from.username,
                type: callData.type,
                conversationId: callData.conversationId
            });

            // Log avant de setter
            console.log('[VoiceCall] 📞 État incomingCall AVANT:', {
                wasNull: incomingCall === null,
                previousCallId: incomingCall?.callId
            });

            setIncomingCall(callData);

            // Log après avoir setter (avec un timeout pour laisser React mettre à jour)
            setTimeout(() => {
                console.log('[VoiceCall] 📞 État incomingCall APRÈS:', {
                    isNull: incomingCall === null,
                    callId: incomingCall?.callId,
                    from: incomingCall?.from.username
                });
            }, 100);
        };

        // Appel accepté
        const handleCallAccepted = async (data: { callId: string; from: string }) => {
            if (!currentCall || currentCall.callId !== data.callId) return;

            console.log('[VoiceCall] Appel accepté par le destinataire');
            console.log('[VoiceCall] État currentCall maintenu:', {
                callId: currentCall.callId,
                status: currentCall.status,
                isActive: currentCall.isActive
            });

            // Vérifier que l'appelant a bien son stream local
            if (!localStreamRef.current) {
                console.error('[VoiceCall] L\'appelant n\'a pas de stream local, tentative de récupération...');
                try {
                    const stream = await getLocalStream(currentCall.type);
                    localStreamRef.current = stream;
                    setCurrentCall(prev => prev ? { ...prev, localStream: stream } : null);
                } catch (error) {
                    console.error('[VoiceCall] Impossible d\'obtenir le stream local pour l\'appelant:', error);
                    return;
                }
            }

            const audioTracks = localStreamRef.current.getAudioTracks();
            console.log('[VoiceCall] Stream local de l\'appelant: audio =', audioTracks.length, 'video =', localStreamRef.current.getVideoTracks().length);

            // Vérifier que les pistes audio sont actives
            if (audioTracks.length > 0 && !audioTracks[0].enabled) {
                console.warn('[VoiceCall] Piste audio de l\'appelant désactivée, activation...');
                audioTracks[0].enabled = true;
            }

            // Créer la connection peer et envoyer l'offre
            const peerConnection = createPeerConnection();

            // Ajouter le stream local de l'appelant à la connexion peer
            localStreamRef.current.getTracks().forEach(track => {
                console.log(`[VoiceCall] Ajout de la track ${track.kind} à la connexion peer de l'appelant`);

                // S'assurer que la piste est bien activée
                if (track.kind === 'audio' && !track.enabled) {
                    console.log('[VoiceCall] Activation de la piste audio locale');
                    track.enabled = true;
                }

                const sender = peerConnection.addTrack(track, localStreamRef.current!);

                // Si c'est une piste audio, définir les contraintes prioritaires
                if (track.kind === 'audio') {
                    try {
                        const params = sender.getParameters();
                        if (params.encodings) {
                            params.encodings.forEach(encoding => {
                                encoding.priority = 'high';
                            });
                            sender.setParameters(params);
                        }
                    } catch (e) {
                        console.warn('[VoiceCall] Impossible de définir les paramètres d\'encodage:', e);
                    }
                }
            });

            try {
                // Créer l'offre WebRTC
                const offerOptions = {
                    offerToReceiveAudio: true,
                    offerToReceiveVideo: currentCall.type === 'video'
                };

                console.log('[VoiceCall] Création de l\'offre avec options:', offerOptions);
                const offer = await peerConnection.createOffer(offerOptions);

                // Vérifier que l'offre SDP contient bien des pistes audio
                if (!offer.sdp || !offer.sdp.includes('m=audio')) {
                    console.error('[VoiceCall] ATTENTION: L\'offre SDP ne contient pas de section audio!');
                } else {
                    console.log('[VoiceCall] Offre SDP contient une section audio');
                }

                // Définir l'offre locale
                await peerConnection.setLocalDescription(offer);

                console.log('[VoiceCall] Envoi de l\'offre WebRTC');
                socket.emit('call:offer', {
                    callId: currentCall.callId,
                    conversationId: currentCall.conversationId,
                    from: user!.id,
                    to: data.from,
                    type: currentCall.type,
                    offer: offer
                });
            } catch (error) {
                console.error('[VoiceCall] Erreur lors de la création de l\'offre:', error);
            }
        };

        // Appel rejeté
        const handleCallRejected = (data: { callId: string; from: string; reason?: string }) => {
            console.log('[VoiceCall] Appel rejeté:', data.reason);
            cleanupCall();
        };

        // Offre WebRTC reçue
        const handleWebRTCOffer = async (data: any) => {
            if (!currentCall || currentCall.callId !== data.callId) return;

            console.log('[VoiceCall] Offre WebRTC reçue');

            const peerConnection = createPeerConnection();

            // S'assurer que le stream local est disponible et correctement ajouté
            if (!localStreamRef.current) {
                console.log('[VoiceCall] Stream local non disponible, tentative d\'obtention...');
                try {
                    const localStream = await getLocalStream(currentCall.type);
                    localStreamRef.current = localStream;

                    // Mettre à jour l'état du call
                    setCurrentCall(prev => prev ? { ...prev, localStream } : null);
                } catch (error) {
                    console.error('[VoiceCall] Impossible d\'obtenir le stream local:', error);
                    return; // Arrêter si on ne peut pas obtenir le stream
                }
            }

            // Ajouter le stream local du destinataire à la connexion peer
            if (localStreamRef.current) {
                console.log('[VoiceCall] Vérification du stream local du destinataire');
                // Vérifier que le stream a bien des tracks audio
                console.log('[VoiceCall] Stream local du destinataire: audio =',
                    localStreamRef.current.getAudioTracks().length,
                    'video =',
                    localStreamRef.current.getVideoTracks().length);

                if (localStreamRef.current.getAudioTracks().length === 0) {
                    console.warn('[VoiceCall] ATTENTION: Le stream du destinataire n\'a pas de piste audio!');
                    try {
                        // Réessayer d'obtenir un stream avec l'audio
                        const newStream = await getLocalStream(currentCall.type);
                        if (newStream.getAudioTracks().length > 0) {
                            console.log('[VoiceCall] Nouveau stream obtenu avec', newStream.getAudioTracks().length, 'pistes audio');
                            localStreamRef.current = newStream;
                            setCurrentCall(prev => prev ? { ...prev, localStream: newStream } : null);
                        }
                    } catch (error) {
                        console.error('[VoiceCall] Échec de la récupération d\'un nouveau stream audio:', error);
                    }
                }
            } else {
                console.error('[VoiceCall] Aucun stream local disponible pour le destinataire!');
                return; // Arrêter si le stream n'est pas disponible
            }

            try {
                // Définir l'offre de l'appelant
                console.log('[VoiceCall] Application de l\'offre reçue');

                // Vérifier que l'offre SDP contient bien des pistes audio
                if (!data.offer.sdp || !data.offer.sdp.includes('m=audio')) {
                    console.error('[VoiceCall] ATTENTION: L\'offre SDP reçue ne contient pas de section audio!');
                } else {
                    console.log('[VoiceCall] Offre SDP reçue contient une section audio');
                    // Ne pas modifier le SDP manuellement; on s'appuie sur addTrack/sendrecv pour la direction.
                }

                await peerConnection.setRemoteDescription(new RTCSessionDescription(data.offer));

                // Ajouter le stream local du destinataire à la connexion peer AVANT de créer la réponse
                if (localStreamRef.current) {
                    console.log('[VoiceCall] Ajout du stream local au destinataire AVANT création de la réponse');

                    localStreamRef.current.getTracks().forEach(track => {
                        console.log(`[VoiceCall] Ajout de la track ${track.kind} à la connexion peer`);

                        // S'assurer que la piste est bien activée
                        if (track.kind === 'audio' && !track.enabled) {
                            console.log('[VoiceCall] Activation de la piste audio locale du destinataire');
                            track.enabled = true;
                        }

                        const sender = peerConnection.addTrack(track, localStreamRef.current!);

                        // Si c'est une piste audio, définir les contraintes prioritaires
                        if (track.kind === 'audio') {
                            try {
                                const params = sender.getParameters();
                                if (params.encodings) {
                                    params.encodings.forEach(encoding => {
                                        encoding.priority = 'high';
                                    });
                                    sender.setParameters(params);
                                }
                            } catch (e) {
                                console.warn('[VoiceCall] Impossible de définir les paramètres d\'encodage:', e);
                            }
                        }
                    });
                }

                // Créer et envoyer la réponse
                console.log('[VoiceCall] Création de la réponse WebRTC');

                // Attendre un court délai pour laisser le temps aux médias de s'initialiser
                await new Promise(resolve => setTimeout(resolve, 500));

                const answer = await peerConnection.createAnswer({
                    // Forcer la réception et l'envoi audio
                    offerToReceiveAudio: true
                });                // Vérifier que la réponse SDP contient bien des pistes audio
                if (!answer.sdp || !answer.sdp.includes('m=audio')) {
                    console.error('[VoiceCall] ATTENTION: La réponse SDP ne contient pas de section audio!');
                } else {
                    console.log('[VoiceCall] Réponse SDP contient une section audio');
                }

                await peerConnection.setLocalDescription(answer);

                console.log('[VoiceCall] Envoi de la réponse WebRTC');
                socket.emit('call:answer', {
                    callId: data.callId,
                    conversationId: data.conversationId,
                    from: user!.id,
                    to: data.from,
                    answer: answer
                });

                // Mise à jour du statut
                setCurrentCall(prev => prev ? { ...prev, status: 'connected' } : null);
            } catch (error) {
                console.error('[VoiceCall] Erreur lors de la gestion de l\'offre:', error);
            }
        };

        // Réponse WebRTC reçue
        const handleWebRTCAnswer = async (data: any) => {
            if (!currentCall || currentCall.callId !== data.callId || !peerConnectionRef.current) return;

            console.log('[VoiceCall] Réponse WebRTC reçue');

            try {
                // S'assurer que la réponse est un objet RTCSessionDescription
                const answer = new RTCSessionDescription(data.answer);
                await peerConnectionRef.current.setRemoteDescription(answer);

                console.log('[VoiceCall] Réponse WebRTC appliquée avec succès');

                // Vérifier l'état de la connexion
                console.log('[VoiceCall] État de la connexion après réponse:', peerConnectionRef.current.connectionState);
                console.log('[VoiceCall] État ICE après réponse:', peerConnectionRef.current.iceConnectionState);

                // Vérifier les transceivers pour s'assurer que l'audio est bien configuré
                const transceivers = peerConnectionRef.current.getTransceivers();
                transceivers.forEach((transceiver, index) => {
                    console.log(`[VoiceCall] Transceiver ${index}:`, {
                        direction: transceiver.direction,
                        currentDirection: transceiver.currentDirection,
                        kind: transceiver.receiver.track?.kind || 'inconnu'
                    });

                    // Forcer la direction sendrecv pour tous les transceivers audio
                    if (transceiver.receiver.track?.kind === 'audio') {
                        console.log(`[VoiceCall] Configuration explicite du transceiver audio en sendrecv`);
                        try {
                            transceiver.direction = 'sendrecv';
                        } catch (e) {
                            console.warn('[VoiceCall] Impossible de modifier la direction du transceiver:', e);
                        }
                    }
                });

                // Vérifier et activer la piste audio distante
                if (peerConnectionRef.current.getReceivers) {
                    const receivers = peerConnectionRef.current.getReceivers();
                    receivers.forEach(receiver => {
                        if (receiver.track && receiver.track.kind === 'audio') {
                            console.log('[VoiceCall] Piste audio distante trouvée, activation...');
                            receiver.track.enabled = true;
                        }
                    });
                }

                // Mettre à jour le statut si ce n'est pas déjà fait
                setCurrentCall(prev => {
                    if (!prev || prev.status === 'connected') return prev;
                    return { ...prev, status: 'connected' };
                });

                // Exécuter le diagnostic audio
                diagAudioStreams();
            } catch (error) {
                console.error('[VoiceCall] Erreur lors de la gestion de la réponse:', error);
            }
        };

        // Candidat ICE reçu
        const handleIceCandidate = async (data: any) => {
            if (!currentCall || currentCall.callId !== data.callId || !peerConnectionRef.current) return;

            try {
                console.log('[VoiceCall] Candidat ICE reçu');

                // Vérifier si le candidat est valide
                if (!data.candidate) {
                    console.warn('[VoiceCall] Candidat ICE reçu est null ou vide');
                    return;
                }

                // Vérifier l'état de la connexion avant d'ajouter le candidat
                if (peerConnectionRef.current.connectionState === 'closed') {
                    console.warn('[VoiceCall] Connexion fermée, impossible d\'ajouter le candidat ICE');
                    return;
                }

                await peerConnectionRef.current.addIceCandidate(data.candidate);

                // Afficher l'état de la connexion ICE après l'ajout du candidat
                console.log('[VoiceCall] État ICE après ajout du candidat:', peerConnectionRef.current.iceConnectionState);
            } catch (error) {
                console.error('[VoiceCall] Erreur lors de l\'ajout du candidat ICE:', error);

                // Ne pas terminer l'appel pour une erreur de candidat ICE
                // Les candidats ICE peuvent échouer sans affecter la connexion
                if (error instanceof Error && error.name !== 'OperationError') {
                    console.warn('[VoiceCall] Erreur non critique de candidat ICE, continuation de l\'appel');
                }
            }
        };

        // Fin d'appel
        const handleCallEnd = (data: { callId: string; from: string; duration?: number }) => {
            console.log('[VoiceCall] ⚠️  APPEL TERMINÉ REÇU:', {
                callId: data.callId,
                from: data.from,
                duration: data.duration,
                currentCallId: currentCall?.callId,
                socketId: socket?.id,
                timestamp: new Date().toISOString()
            });

            // DEBUG: Vérifier si c'est un faux positif du reverse proxy
            if (currentCall && currentCall.callId === data.callId) {
                // Ajouter un délai pour voir si c'est un bug de timing
                console.log('[VoiceCall] 🔄 Attente de 2s avant nettoyage (debug reverse proxy)...');

                setTimeout(() => {
                    if (currentCall && currentCall.callId === data.callId) {
                        console.log('[VoiceCall] ✅ Confirmation de fin d\'appel après délai');
                        cleanupCall();
                    } else {
                        console.log('[VoiceCall] 🚫 Appel déjà nettoyé ou différent - ignore');
                    }
                }, 2000);
            } else {
                console.log('[VoiceCall] Fin d\'appel ignorée - pas notre appel ou pas d\'appel actif');
            }
        };

        // Mute distant
        const handleRemoteMute = (data: { callId: string; from: string; isMuted: boolean }) => {
            console.log('[VoiceCall] Mute distant:', data.isMuted);
            // Optionnel: afficher un indicateur que l'autre personne est en mute
        };

        // Appel initié confirmé (pour l'appelant)
        const handleCallInitiated = (data: { callId: string; status: string; recipient: User }) => {
            console.log('[VoiceCall] Confirmation que l\'appel a été initié:', data);

            // Mettre à jour le currentCall avec la confirmation
            setCurrentCall(prev => {
                if (prev && prev.callId === data.callId) {
                    return {
                        ...prev,
                        status: 'calling' as const
                    };
                }
                return prev;
            });
        };

        // Attacher les listeners
        console.log('[VoiceCall] 🔌 Attachement des listeners socket pour les appels');
        console.log('[VoiceCall] 🌐 Socket Debug Info:', {
            socketId: socket.id,
            connected: socket.connected,
            url: (socket as any).io?.uri || 'unknown',
            transport: (socket as any).io?.engine?.transport?.name || 'unknown'
        });
        socket.on('call:initiate', handleIncomingCall);
        socket.on('call:initiated', handleCallInitiated);
        socket.on('call:accept', handleCallAccepted);
        socket.on('call:reject', handleCallRejected);
        socket.on('call:offer', handleWebRTCOffer);
        socket.on('call:answer', handleWebRTCAnswer);
        socket.on('call:ice-candidate', handleIceCandidate);
        socket.on('call:end', handleCallEnd);
        socket.on('call:mute', handleRemoteMute);
        socket.on('call:video-toggle', async (data: { callId: string; from: string; isVideoEnabled: boolean }) => {
            if (!currentCall || currentCall.callId !== data.callId) return;
            console.log('[VoiceCall] Toggle vidéo distant:', data.isVideoEnabled);

            // Côté destinataire: ne pas activer sa propre caméra automatiquement.
            // On met juste à jour l'état pour piloter l'UI (overlay vidéo côté récepteur).
            setCurrentCall(prev => prev ? { ...prev, isVideoEnabled: data.isVideoEnabled || prev.isVideoEnabled } : prev);
        });

        return () => {
            socket.off('call:initiate', handleIncomingCall);
            socket.off('call:initiated', handleCallInitiated);
            socket.off('call:accept', handleCallAccepted);
            socket.off('call:reject', handleCallRejected);
            socket.off('call:offer', handleWebRTCOffer);
            socket.off('call:answer', handleWebRTCAnswer);
            socket.off('call:ice-candidate', handleIceCandidate);
            socket.off('call:end', handleCallEnd);
            socket.off('call:mute', handleRemoteMute);
            socket.off('call:video-toggle');
        };
    }, [socket, currentCall, user, createPeerConnection, cleanupCall]);

    // Nettoyage au démontage
    useEffect(() => {
        return () => {
            cleanupCall();
        };
    }, [cleanupCall]);

    // Debug temporaire avant return
    const isCallActive = currentCall !== null && currentCall.isActive;
    const hasIncomingCall = incomingCall !== null;

    // Log désactivé pour éviter la pollution de la console
    // console.log('[VoiceCall Hook] Return values:', {
    //     currentCall: !!currentCall,
    //     incomingCall: !!incomingCall,
    //     isCallActive,
    //     hasIncomingCall,
    //     currentCallStatus: currentCall?.status
    // });

    return {
        currentCall,
        incomingCall,
        initiateCall,
        acceptCall,
        rejectCall,
        endCall,
        toggleMute,
        toggleVideo,
        formatDuration,
        isCallActive,
        hasIncomingCall,
        diagAudioStreams
    };
}

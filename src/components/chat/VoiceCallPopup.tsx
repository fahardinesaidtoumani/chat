'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useVoiceCall } from '@/contexts/VoiceCallContext';
import AudioTestDialog from './AudioTestDialog';
import { Avatar } from '@/components/ui/Avatar';
import {
    PhoneIcon,
    PhoneXMarkIcon,
    MicrophoneIcon,
    SpeakerXMarkIcon,
    SpeakerWaveIcon,
    Cog6ToothIcon
} from '@heroicons/react/24/outline';
import {
    PhoneIcon as PhoneIconSolid,
    MicrophoneIcon as MicrophoneIconSolid
} from '@heroicons/react/24/solid';
import { VideoCameraIcon } from '@heroicons/react/24/outline';

/**
 * Popup d'appel vocal - Interface minimaliste overlay
 * Similaire au popup de notifications mais pour les appels
 */
export default function VoiceCallPopup() {
    // console.log('[VoiceCallPopup] Composant rendu');

    const {
        currentCall,
        incomingCall,
        acceptCall,
        rejectCall,
        endCall,
        toggleMute,
        formatDuration,
        isCallActive,
        hasIncomingCall
    } = useVoiceCall();

    const [audioOutputDevices, setAudioOutputDevices] = useState<MediaDeviceInfo[]>([]);
    const [selectedOutput, setSelectedOutput] = useState<string>('default');
    const [showAudioTest, setShowAudioTest] = useState(false);
    const [audioPlaying, setAudioPlaying] = useState(false);

    // Référence à l'élément audio pour le stream distant
    const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

    // Debug pour traquer les changements dans currentCall
    useEffect(() => {
        console.log('[VoiceCallPopup] currentCall changed:', {
            exists: !!currentCall,
            status: currentCall?.status,
            hasRemoteStream: !!currentCall?.remoteStream,
            remoteStreamTracks: currentCall?.remoteStream?.getTracks().length || 0
        });
    }, [currentCall]);

    // Charger les dispositifs audio disponibles
    useEffect(() => {
        const loadAudioDevices = async () => {
            try {
                const devices = await navigator.mediaDevices.enumerateDevices();
                const outputs = devices.filter(device => device.kind === 'audiooutput');
                setAudioOutputDevices(outputs);
            } catch (error) {
                console.error('[VoiceCall] Erreur lors du chargement des dispositifs audio:', error);
            }
        };

        if (isCallActive || hasIncomingCall) {
            loadAudioDevices();
        }
    }, [isCallActive, hasIncomingCall]);

    // Gérer le stream audio distant
    useEffect(() => {
        console.log('[VoiceCallPopup] useEffect remoteStream déclenché:', {
            hasRemoteStream: !!currentCall?.remoteStream,
            hasAudioRef: !!remoteAudioRef.current,
            currentCall: !!currentCall
        });

        if (currentCall?.remoteStream && remoteAudioRef.current) {
            console.log('[VoiceCallPopup] Connexion du stream audio distant');

            // Connecter le stream distant à l'élément audio
            remoteAudioRef.current.srcObject = currentCall.remoteStream;

            // Configuration pour assurer la lecture
            remoteAudioRef.current.volume = 1.0;
            remoteAudioRef.current.muted = false;
            remoteAudioRef.current.autoplay = true;

            // Événements pour tracer l'état de lecture
            remoteAudioRef.current.onplay = () => {
                console.log('[VoiceCall] Audio distant en cours de lecture');
                setAudioPlaying(true);
            };

            remoteAudioRef.current.onpause = () => {
                console.log('[VoiceCall] Audio distant en pause');
                setAudioPlaying(false);
            };

            remoteAudioRef.current.onerror = (error) => {
                console.error('[VoiceCall] Erreur audio distant:', error);
                setAudioPlaying(false);
            };

            // Vérifier si le stream a des tracks actifs
            const hasActiveTracks = currentCall.remoteStream.getAudioTracks().some(track => track.enabled);
            if (hasActiveTracks) {
                console.log('[VoiceCall] Stream distant avec tracks actifs détecté');
                setAudioPlaying(true);

                // Forcer la lecture si nécessaire
                remoteAudioRef.current.play().catch(e => {
                    console.warn('[VoiceCall] Impossible de démarrer la lecture automatique:', e);
                });
            } else {
                console.warn('[VoiceCall] Aucune piste audio active dans le stream distant');
            }
        } else if (currentCall?.remoteStream) {
            // Si on a un stream mais pas de ref audio, essayer de créer un élément temporaire
            console.log('[VoiceCallPopup] RemoteStream disponible mais pas de ref audio, création d\'un élément temporaire');

            const tempAudio = document.createElement('audio');
            tempAudio.srcObject = currentCall.remoteStream;
            tempAudio.autoplay = true;
            tempAudio.volume = 1.0;
            tempAudio.muted = false;

            // Ajouter au DOM temporairement
            tempAudio.style.display = 'none';
            document.body.appendChild(tempAudio);

            tempAudio.play().then(() => {
                console.log('[VoiceCall] Audio temporaire démarré avec succès');

                // Vérifier que l'audio est bien joué après un court délai
                setTimeout(() => {
                    if (tempAudio.paused) {
                        console.log('[VoiceCall] Tentative de redémarrage de l\'audio temporaire');
                        tempAudio.play().catch(e => {
                            console.error('[VoiceCall] Échec du redémarrage audio:', e);
                        });
                    }
                }, 1000);

                // Diagnostic audio
                console.log('[VoiceCall] Diagnostic audio temporaire:', {
                    volume: tempAudio.volume,
                    muted: tempAudio.muted,
                    paused: tempAudio.paused,
                    readyState: tempAudio.readyState,
                    networkState: tempAudio.networkState,
                    srcObject: !!tempAudio.srcObject
                });
            }).catch(e => {
                console.error('[VoiceCall] Erreur audio temporaire:', e);

                // Tentative de récupération
                setTimeout(() => {
                    tempAudio.play().catch(e2 => {
                        console.error('[VoiceCall] Échec de la récupération audio:', e2);
                    });
                }, 1000);
            });

            // Garder l'élément audio actif pendant toute la durée de l'appel
            // Il sera nettoyé quand l'appel se termine
            const cleanupAudio = () => {
                if (document.body.contains(tempAudio)) {
                    document.body.removeChild(tempAudio);
                    console.log('[VoiceCall] Élément audio temporaire supprimé');
                }
            };

            // Nettoyer quand l'appel se termine
            const checkCallEnd = setInterval(() => {
                if (!currentCall || !currentCall.isActive) {
                    cleanupAudio();
                    clearInterval(checkCallEnd);
                }
            }, 1000);
        }
    }, [currentCall?.remoteStream]);

    // Changer le périphérique de sortie audio
    const changeAudioOutput = useCallback(async (deviceId: string) => {
        if (remoteAudioRef.current && 'setSinkId' in remoteAudioRef.current) {
            try {
                await (remoteAudioRef.current as any).setSinkId(deviceId);
                setSelectedOutput(deviceId);
                console.log('[VoiceCall] Périphérique audio changé:', deviceId);
            } catch (error) {
                console.error('[VoiceCall] Erreur lors du changement de périphérique:', error);
            }
        }
    }, []);

    // Debug temporaire pour traquer les problèmes d'affichage
    useEffect(() => {

    }, [currentCall, hasIncomingCall, isCallActive]);

    // Ne rien afficher si pas d'appel OU si on est en mode vidéo (overlay dédié)
    const isVideoMode = !!currentCall && (currentCall.type === 'video' || currentCall.isVideoEnabled);
    const shouldShow = ((currentCall !== null) || hasIncomingCall) && !isVideoMode;

    if (!shouldShow) return null;

    // Debug temporaire


    // Rendu pour appel entrant
    if (hasIncomingCall && incomingCall) {
        console.log('[VoiceCallPopup] 🎯 Affichage du popup d\'appel entrant');
        return (
            <>
                <AnimatePresence>
                    <motion.div
                        key="incoming-overlay"
                        className="fixed inset-0 z-[9999] flex items-start justify-center pt-24 p-4 pointer-events-none"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.9, type: 'spring' }}
                    >
                        {/* Popup d'appel entrant */}
                        <motion.div
                            key="incoming-popup"
                            className="glass-panel max-w-sm w-full p-6 text-center pointer-events-auto"
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.8, opacity: 0 }}
                            transition={{ duration: 0.1 }}
                        >
                            {/* Photo/Avatar de l'appelant */}
                            <div className="mb-4">
                                <Avatar
                                    user={incomingCall.from}
                                    size="large"
                                    className="w-20 h-20 mx-auto"
                                />
                            </div>

                            {/* Nom de l'appelant */}
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                {incomingCall.from.displayName || incomingCall.from.username}
                            </h3>

                            {/* Type d'appel */}
                            <p className="text-sm text-gray-600 mb-6">
                                {incomingCall.type === 'video' ? '📹 Appel vidéo entrant...' : '📞 Appel vocal entrant...'}
                            </p>

                            {/* Animation de vibration */}
                            <motion.div
                                className="mb-6"
                                animate={{
                                    scale: [1, 1.05, 1],
                                    rotate: [0, 2, -2, 0]
                                }}
                                transition={{
                                    duration: 0.8,
                                    repeat: Infinity,
                                    ease: 'easeInOut'
                                }}
                            >
                                <PhoneIcon className="w-8 h-8 text-blue-500 mx-auto" />
                            </motion.div>

                            {/* Boutons d'action */}
                            <div className="flex space-x-4 justify-center">
                                {/* Rejeter */}
                                <motion.button
                                    onClick={rejectCall}
                                    className="w-14 h-14 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white shadow-lg"
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                >
                                    <PhoneXMarkIcon className="w-6 h-6" />
                                </motion.button>

                                {/* Accepter */}
                                <motion.button
                                    onClick={acceptCall}
                                    className="w-14 h-14 bg-green-500 hover:bg-green-600 rounded-full flex items-center justify-center text-white shadow-lg"
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                >
                                    <PhoneIconSolid className="w-6 h-6" />
                                </motion.button>
                            </div>
                        </motion.div>
                    </motion.div>
                </AnimatePresence>
            </>
        );
    }

    // Popup d'appel en cours - non bloquant, positionné en haut à droite
    if (currentCall && currentCall.isActive) {
        const otherParticipant = currentCall.isIncoming
            ? currentCall.participants.caller
            : currentCall.participants.recipient;

        const getStatusText = () => {
            switch (currentCall.status) {
                case 'calling':
                    return 'Appel en cours...';
                case 'ringing':
                    return 'Sonnerie...';
                case 'connected':
                    return formatDuration(currentCall.duration);
                case 'ended':
                    return 'Appel terminé';
                case 'failed':
                    return 'Échec de l\'appel';
                default:
                    return 'Connexion...';
            }
        };

        const getStatusColor = () => {
            switch (currentCall.status) {
                case 'connected':
                    return 'text-green-600';
                case 'calling':
                case 'ringing':
                    return 'text-blue-600';
                case 'ended':
                case 'failed':
                    return 'text-red-600';
                default:
                    return 'text-gray-600';
            }
        };

        return (
            <>
                <AnimatePresence>
                    <motion.div
                        key="active-popup"
                        className="fixed inset-0 z-[9999] flex items-start justify-center pt-24 p-4 pointer-events-none"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                    >
                        <motion.div
                            className="max-w-md w-full flex flex-col items-center glass-panel p-6 pointer-events-auto"
                            style={{
                                boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
                                backdropFilter: 'blur(15px)',
                                WebkitBackdropFilter: 'blur(15px)',
                                border: '1px solid rgba(255, 255, 255, 0.18)',
                                borderRadius: '1rem',
                                background: 'rgba(255, 255, 255, 0.6)'
                            }}
                            initial={{ opacity: 0, y: 40, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 40, scale: 0.95 }}
                            transition={{ duration: 0.25, type: 'spring' }}
                        >
                            {/* En-tête avec info du contact */}
                            <div className="flex items-center space-x-3 mb-3 w-full px-4">
                                {/* Avatar */}
                                <div className="relative">
                                    <Avatar
                                        user={otherParticipant}
                                        size="medium"
                                        className="w-12 h-12"
                                    />

                                    {/* Indicateur d'appel actif */}
                                    {currentCall.status === 'connected' && (
                                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white animate-pulse"></div>
                                    )}
                                </div>
                                {/* Infos contact */}
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-medium text-gray-900 truncate">
                                        {otherParticipant.displayName || otherParticipant.username}
                                    </h4>
                                    <p className={`text-sm ${getStatusColor()}`}>
                                        {getStatusText()}
                                        {/* Indicateur audio */}
                                        {currentCall.status === 'connected' && (
                                            <span className="ml-2">
                                                {audioPlaying ? '🔊' : '🔇'}
                                            </span>
                                        )}
                                    </p>
                                </div>
                            </div>

                            {/* Contrôles d'appel */}
                            <div className="flex items-center justify-center space-x-4 mt-2 w-full">
                                {/* Bouton Mute */}
                                <motion.button
                                    onClick={toggleMute}
                                    className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${currentCall.isMuted
                                        ? 'bg-red-100 text-red-600 hover:bg-red-200'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    title={currentCall.isMuted ? 'Activer le micro' : 'Couper le micro'}
                                >
                                    {currentCall.isMuted ? (
                                        <SpeakerXMarkIcon className="w-6 h-6" />
                                    ) : (
                                        <MicrophoneIcon className="w-6 h-6" />
                                    )}
                                </motion.button>

                                {/* Bouton Haut-parleur */}
                                <motion.button
                                    onClick={() => {
                                        if (!audioPlaying && remoteAudioRef.current) {
                                            remoteAudioRef.current.play().catch(console.error);
                                        }
                                        const defaultDevice = audioOutputDevices.find(d => d.deviceId === 'default');
                                        const speakerDevice = audioOutputDevices.find(d =>
                                            d.label.toLowerCase().includes('speaker') ||
                                            d.label.toLowerCase().includes('haut-parleur')
                                        );
                                        const nextDevice = selectedOutput === 'default'
                                            ? (speakerDevice?.deviceId || 'default')
                                            : 'default';
                                        changeAudioOutput(nextDevice);
                                    }}
                                    className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${audioPlaying
                                        ? 'bg-green-100 text-green-600 hover:bg-green-200'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    title={`${audioPlaying ? '🔊' : '🔇'} Sortie audio: ${audioOutputDevices.find(d => d.deviceId === selectedOutput)?.label || 'Par défaut'}`}
                                >
                                    <SpeakerWaveIcon className="w-6 h-6" />
                                </motion.button>

                                <motion.button
                                    onClick={() => setShowAudioTest(true)}
                                    className="w-12 h-12 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-600 transition-colors"
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    title="Test audio"
                                >
                                    <Cog6ToothIcon className="w-6 h-6" />
                                </motion.button>

                                {/* Bouton basculer en vidéo */}
                                <motion.button
                                    onClick={async () => {
                                        // Déclenche un passage en vidéo côté local via toggleVideo
                                        const { toggleVideo } = useVoiceCall() as any;
                                        await toggleVideo();
                                    }}
                                    className="w-12 h-12 bg-purple-100 hover:bg-purple-200 rounded-full flex items-center justify-center text-purple-600 transition-colors"
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    title="Passer en appel vidéo"
                                >
                                    <VideoCameraIcon className="w-6 h-6" />
                                </motion.button>

                                {/* Bouton Raccrocher */}
                                <motion.button
                                    onClick={endCall}
                                    className="w-12 h-12 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white transition-colors"
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    title="Raccrocher"
                                >
                                    <PhoneXMarkIcon className="w-6 h-6" />
                                </motion.button>
                            </div>

                            {/* Barre de progression pour les appels en attente */}
                            {(currentCall.status === 'calling' || currentCall.status === 'ringing') && (
                                <div className="mt-3 w-full px-4">
                                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                                        <motion.div
                                            className="bg-blue-500 h-1.5 rounded-full"
                                            initial={{ width: '0%' }}
                                            animate={{ width: '100%' }}
                                            transition={{ duration: 30, ease: 'linear' }}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Visualiseur audio pour les appels connectés */}
                            {currentCall.status === 'connected' && !currentCall.isMuted && (
                                <div className="mt-3 flex items-center justify-center space-x-1">
                                    {[...Array(5)].map((_, i) => (
                                        <motion.div
                                            key={`audio-viz-${i}`}
                                            className="w-1.5 bg-green-500 rounded-full"
                                            animate={{
                                                height: [6, 16, 6],
                                            }}
                                            transition={{
                                                duration: 0.5,
                                                repeat: Infinity,
                                                delay: i * 0.1,
                                            }}
                                        />
                                    ))}
                                </div>
                            )}
                        </motion.div>
                    </motion.div>
                </AnimatePresence>
            </>
        );
    }

    return (
        <>
            {/* Élément audio caché pour le stream distant */}
            <audio
                ref={remoteAudioRef}
                style={{ display: 'none' }}
                autoPlay
                playsInline
                muted={false}

            />

            {showAudioTest && (
                <AudioTestDialog
                    isOpen={showAudioTest}
                    onClose={() => setShowAudioTest(false)}
                />
            )}
        </>
    );
}

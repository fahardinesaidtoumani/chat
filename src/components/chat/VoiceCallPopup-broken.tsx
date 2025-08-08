'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useVoiceCall } from '@/hooks/useVoiceCall';
import AudioTestDialog from './AudioTestDialog';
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

/**
 * Popup d'appel vocal - Interface minimaliste overlay
 * Similaire au popup de notifications mais pour les appels
 */
export default function VoiceCallPopup() {
    console.log('[VoiceCallPopup] Composant rendu');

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
    const remoteAudioRef = useRef<HTMLAudioElement | null>(null);    // Charger les dispositifs audio disponibles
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
        if (currentCall?.remoteStream && remoteAudioRef.current) {
            console.log('[VoiceCallPopup] Connexion du stream audio distant');

            // Connecter le stream distant à l'élément audio
            remoteAudioRef.current.srcObject = currentCall.remoteStream;

            // Configuration pour assurer la lecture
            remoteAudioRef.current.volume = 1.0;
            remoteAudioRef.current.muted = false;

            // Événements pour tracer l'état de lecture
            remoteAudioRef.current.onplay = () => {
                console.log('[VoiceCall] Audio distant en cours de lecture');
                setAudioPlaying(true);
            };

            remoteAudioRef.current.onpause = () => {
                console.log('[VoiceCall] Audio distant en pause');
                setAudioPlaying(false);
            };

            remoteAudioRef.current.onerror = (e) => {
                console.error('[VoiceCall] Erreur audio:', e);
                setAudioPlaying(false);
            };

            // Assurer la lecture automatique avec gestion d'erreur
            const playAudio = async () => {
                try {
                    await remoteAudioRef.current?.play();
                    console.log('[VoiceCall] Audio distant démarré avec succès');
                } catch (error) {
                    console.error('[VoiceCall] Erreur lors de la lecture audio:', error);

                    // Si l'autoplay est bloqué, on essaie après une interaction utilisateur
                    if (error instanceof Error && error.name === 'NotAllowedError') {
                        console.log('[VoiceCall] Autoplay bloqué - En attente d\'interaction utilisateur');

                        // Essayer de relancer après un petit délai
                        setTimeout(() => {
                            remoteAudioRef.current?.play().catch(e => {
                                console.log('[VoiceCall] Deuxième tentative de lecture échouée:', e);
                            });
                        }, 1000);
                    }
                }
            };

            playAudio();
        }
    }, [currentCall?.remoteStream]);    // Changer le périphérique de sortie audio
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

    // Ne rien afficher si pas d'appel
    // TEMPORAIRE: Forcer l'affichage pour debug
    const shouldShow = isCallActive || hasIncomingCall || currentCall;
    if (!shouldShow) return null;

    // Debug temporaire
    // console.log('[VoiceCallPopup] État actuel:', {
    //     isCallActive,
    //     hasIncomingCall,
    //     currentCall: currentCall?.status,
    //     incomingCall: !!incomingCall,
    //     shouldShow,
    //     currentCallExists: !!currentCall
    // });

    // Rendu pour appel entrant
    if (hasIncomingCall && incomingCall) {
        return (
            <>
                <AnimatePresence>
                    <motion.div
                        key="incoming-call-overlay"
                        className="fixed inset-0 bg-black bg-opacity-60 z-[9999] flex items-center justify-center p-4"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                    >
                        {/* Popup d'appel entrant */}
                        <motion.div
                            key="incoming-call-popup"
                            className="glass-panel max-w-sm w-full p-6 text-center"
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.8, opacity: 0 }}
                            transition={{ duration: 0.3, type: 'spring' }}
                        >
                            {/* Photo/Avatar de l'appelant */}
                            <div className="mb-4">
                                <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-2xl mx-auto">
                                    {incomingCall.from.displayName?.[0]?.toUpperCase() ||
                                        incomingCall.from.username[0]?.toUpperCase()}
                                </div>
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

                    {/* Élément audio caché pour le stream distant */}
                    <audio
                        ref={remoteAudioRef}
                        autoPlay
                        playsInline
                        controls={false}
                        style={{ display: 'none' }}
                    />
                </AnimatePresence>

                {showAudioTest && (
                    <AudioTestDialog
                        isOpen={showAudioTest}
                        onClose={() => setShowAudioTest(false)}
                    />
                )}
            </>
        );
    }

    // Rendu pour appel en cours
    // TEMPORAIRE: Utiliser currentCall directement au lieu de isCallActive
    if (currentCall && !hasIncomingCall) {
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
                        key="active-call-overlay"
                        className="fixed inset-0 bg-black bg-opacity-40 z-[9999] flex items-center justify-center p-4"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                    >
                        {/* Popup d'appel en cours - Centré sur l'écran */}
                        <motion.div
                            key="active-call-popup"
                            className="glass-panel max-w-sm w-full p-6 shadow-2xl border border-gray-200"
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.8, opacity: 0 }}
                            transition={{ duration: 0.3, type: 'spring' }}
                        >
                            {/* En-tête avec info du contact */}
                            <div className="flex items-center space-x-3 mb-4">
                                {/* Avatar */}
                                <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold relative">
                                    {otherParticipant.displayName?.[0]?.toUpperCase() ||
                                        otherParticipant.username[0]?.toUpperCase()}

                                    {/* Indicateur d'appel actif */}
                                    {currentCall.status === 'connected' && (
                                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white">
                                            <div className="w-full h-full rounded-full bg-green-500 animate-pulse"></div>
                                        </div>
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
                            <div className="flex items-center justify-center space-x-4">
                                {/* Bouton Mute */}
                                <motion.button
                                    onClick={toggleMute}
                                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${currentCall.isMuted
                                        ? 'bg-red-100 text-red-600 hover:bg-red-200'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    title={currentCall.isMuted ? 'Activer le micro' : 'Couper le micro'}
                                >
                                    {currentCall.isMuted ? (
                                        <SpeakerXMarkIcon className="w-5 h-5" />
                                    ) : (
                                        <MicrophoneIcon className="w-5 h-5" />
                                    )}
                                </motion.button>

                                {/* Bouton Haut-parleur */}
                                <motion.button
                                    onClick={() => {
                                        // Si l'audio ne joue pas, essayer de le forcer
                                        if (!audioPlaying && remoteAudioRef.current) {
                                            console.log('[VoiceCall] Tentative de forcer la lecture audio');
                                            remoteAudioRef.current.play().catch(console.error);
                                        }

                                        // Basculer entre haut-parleur et écouteur par défaut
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
                                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${audioPlaying
                                        ? 'bg-green-100 text-green-600 hover:bg-green-200'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    title={`${audioPlaying ? '🔊' : '🔇'} Sortie audio: ${audioOutputDevices.find(d => d.deviceId === selectedOutput)?.label || 'Par défaut'}`}
                                >
                                    <SpeakerWaveIcon className="w-5 h-5" />
                                </motion.button>                            <motion.button
                                    onClick={() => setShowAudioTest(true)}
                                    className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-600 transition-colors"
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    title="Test audio"
                                >
                                    <Cog6ToothIcon className="w-5 h-5" />
                                </motion.button>

                                {/* Bouton Raccrocher */}
                                <motion.button
                                    onClick={endCall}
                                    className="w-10 h-10 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white transition-colors"
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    title="Raccrocher"
                                >
                                    <PhoneXMarkIcon className="w-5 h-5" />
                                </motion.button>
                            </div>

                            {/* Barre de progression pour les appels en attente */}
                            {(currentCall.status === 'calling' || currentCall.status === 'ringing') && (
                                <div className="mt-4">
                                    <div className="w-full bg-gray-200 rounded-full h-1">
                                        <motion.div
                                            className="bg-blue-500 h-1 rounded-full"
                                            initial={{ width: '0%' }}
                                            animate={{ width: '100%' }}
                                            transition={{ duration: 30, ease: 'linear' }}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Visualiseur audio pour les appels connectés */}
                            {currentCall.status === 'connected' && !currentCall.isMuted && (
                                <div className="mt-4 flex items-center justify-center space-x-1">
                                    {[...Array(5)].map((_, i) => (
                                        <motion.div
                                            key={i}
                                            className="w-1 bg-green-500 rounded-full"
                                            animate={{
                                                height: [4, 12, 4],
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

                    {/* Élément audio caché pour le stream distant */}
                    <audio
                        ref={remoteAudioRef}
                        autoPlay
                        playsInline
                        controls={false}
                        style={{ display: 'none' }}
                    />
                </AnimatePresence>

                {showAudioTest && (
                    <AudioTestDialog
                        isOpen={showAudioTest}
                        onClose={() => setShowAudioTest(false)}
                    />
                )}
            </>
        );
    }

    return (
        <>
            {/* Élément audio global pour les streams distants */}
            <audio
                ref={remoteAudioRef}
                autoPlay
                playsInline
                controls={false}
                style={{ display: 'none' }}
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

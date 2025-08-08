'use client';

import { useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useVoiceCall } from '@/contexts/VoiceCallContext';
import { PhoneXMarkIcon, MicrophoneIcon, VideoCameraIcon, ArrowPathIcon } from '@heroicons/react/24/outline';

export default function VideoCallOverlay() {
    const { currentCall, isCallActive, toggleMute, endCall, toggleVideo, flipCamera } = useVoiceCall() as any;

    const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
    const localVideoRef = useRef<HTMLVideoElement | null>(null);

    const hasRemoteVideo = !!currentCall?.remoteStream && currentCall.remoteStream.getVideoTracks().length > 0;
    const hasLocalVideo = !!currentCall?.localStream && currentCall.localStream.getVideoTracks().length > 0;
    const shouldShow = isCallActive && (currentCall?.type === 'video' || hasRemoteVideo || hasLocalVideo);

    // Attacher les streams aux balises video
    useEffect(() => {
        if (!shouldShow) return;
        if (remoteVideoRef.current && currentCall?.remoteStream) {
            remoteVideoRef.current.srcObject = currentCall.remoteStream as MediaStream;
        }
        if (localVideoRef.current && currentCall?.localStream) {
            localVideoRef.current.srcObject = currentCall.localStream as MediaStream;
        }
    }, [shouldShow, currentCall?.remoteStream, currentCall?.localStream]);

    if (!shouldShow) return null;

    const isMuted = !!currentCall?.isMuted;
    const isVideoEnabled = !!currentCall?.isVideoEnabled;

    return (
        <AnimatePresence>
            <motion.div
                key="video-overlay"
                className="fixed left-0 right-0 z-40"
                style={{
                    // Espace sous le header et au-dessus de la zone de saisie (optimisé mobile)
                    top: 'max(100px, calc(env(safe-area-inset-top) + 80px))',
                    bottom: 'max(160px, calc(env(safe-area-inset-bottom) + 140px))',
                    paddingLeft: 'max(12px, env(safe-area-inset-left))',
                    paddingRight: 'max(12px, env(safe-area-inset-right))',
                }}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                transition={{ duration: 0.2 }}
            >
                <div
                    className="relative w-full h-full overflow-hidden rounded-2xl border"
                    style={{
                        background: 'rgba(30, 41, 59, 0.35)',
                        backdropFilter: 'blur(20px)',
                        WebkitBackdropFilter: 'blur(20px)',
                        borderColor: 'rgba(148, 163, 184, 0.25)',
                        boxShadow: '0 16px 48px rgba(0,0,0,0.35)',
                    }}
                >
                    {/* Vidéo distante */}
                    <video
                        ref={remoteVideoRef}
                        className="absolute inset-0 w-full h-full object-contain bg-black/40"
                        playsInline
                        autoPlay
                        controls={false}
                        muted={false}
                    />

                    {/* Aperçu local en PIP */}
                    <div className="absolute right-3 bottom-3 w-28 h-40 rounded-xl overflow-hidden border"
                        style={{ borderColor: 'rgba(148,163,184,0.3)', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
                        <video
                            ref={localVideoRef}
                            className="w-full h-full object-cover bg-black/50"
                            playsInline
                            autoPlay
                            muted
                            controls={false}
                        />
                    </div>

                    {/* Barre de contrôles flottante */}
                    <div className="absolute left-0 right-0 bottom-4 mx-auto flex items-center justify-center gap-4 px-4">
                        <button
                            onClick={() => endCall()}
                            className="p-4 rounded-full text-white shadow-lg"
                            style={{
                                background: 'linear-gradient(135deg, rgba(239,68,68,0.9), rgba(220,38,38,0.9))',
                                boxShadow: '0 12px 32px rgba(239,68,68,0.35)',
                            }}
                            aria-label="Raccrocher"
                        >
                            <PhoneXMarkIcon className="w-6 h-6" />
                        </button>

                        <button
                            onClick={() => toggleMute()}
                            className="p-4 rounded-full backdrop-blur-md border text-white"
                            style={{
                                background: 'rgba(30,41,59,0.45)',
                                borderColor: 'rgba(148,163,184,0.25)',
                            }}
                            aria-label={isMuted ? 'Activer le micro' : 'Couper le micro'}
                        >
                            <MicrophoneIcon className={`w-6 h-6 ${isMuted ? 'opacity-50' : ''}`} />
                        </button>

                        <button
                            onClick={() => toggleVideo()}
                            className="p-4 rounded-full backdrop-blur-md border text-white"
                            style={{
                                background: 'rgba(30,41,59,0.45)',
                                borderColor: 'rgba(148,163,184,0.25)',
                            }}
                            aria-label={isVideoEnabled ? 'Désactiver la caméra' : 'Activer la caméra'}
                        >
                            <VideoCameraIcon className={`w-6 h-6 ${isVideoEnabled ? '' : 'opacity-50'}`} />
                        </button>

                        <button
                            onClick={() => flipCamera()}
                            className="p-4 rounded-full backdrop-blur-md border text-white"
                            style={{
                                background: 'rgba(30,41,59,0.45)',
                                borderColor: 'rgba(148,163,184,0.25)',
                            }}
                            aria-label="Retourner la caméra"
                        >
                            <ArrowPathIcon className="w-6 h-6" />
                        </button>
                    </div>
                </div>
            </motion.div>
        </AnimatePresence>
    );
}



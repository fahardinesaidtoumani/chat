'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    MicrophoneIcon,
    StopIcon,
    PaperAirplaneIcon,
    XMarkIcon,
    PlayIcon,
    PauseIcon
} from '@heroicons/react/24/outline';
import { MicrophoneIcon as MicrophoneIconSolid } from '@heroicons/react/24/solid';

interface VoiceRecorderProps {
    onSend: (audioUrl: string, metadata: {
        fileName: string;
        fileSize: number;
        mimeType: string;
        duration: number;
    }) => void;
    onCancel: () => void;
    isVisible: boolean;
}

export function VoiceRecorder({ onSend, onCancel, isVisible }: VoiceRecorderProps) {
    const [isRecording, setIsRecording] = useState(false);
    const [hasRecording, setHasRecording] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [duration, setDuration] = useState(0);
    const [isUploading, setIsUploading] = useState(false);
    const [permissionDenied, setPermissionDenied] = useState(false);

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    // Nettoyer les ressources
    const cleanup = useCallback(() => {
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (mediaRecorderRef.current) {
            mediaRecorderRef.current = null;
        }
        audioChunksRef.current = [];
        setDuration(0);
        setIsRecording(false);
        setHasRecording(false);
        setIsPlaying(false);
        setPermissionDenied(false);
    }, []);

    // Nettoyer au démontage
    useEffect(() => {
        return cleanup;
    }, [cleanup]);

    // Démarrer l'enregistrement
    const startRecording = async () => {
        try {
            setPermissionDenied(false);

            // Demander l'accès au microphone
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                    sampleRate: 48000
                }
            });

            streamRef.current = stream;
            audioChunksRef.current = [];

            // Utiliser le format le plus compatible
            const options: MediaRecorderOptions = {};
            if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
                options.mimeType = 'audio/webm;codecs=opus';
            } else if (MediaRecorder.isTypeSupported('audio/webm')) {
                options.mimeType = 'audio/webm';
            } else if (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')) {
                options.mimeType = 'audio/ogg;codecs=opus';
            } else {
                options.mimeType = 'audio/ogg';
            }

            const mediaRecorder = new MediaRecorder(stream, options);
            mediaRecorderRef.current = mediaRecorder;

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            mediaRecorder.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: options.mimeType });
                const audioUrl = URL.createObjectURL(audioBlob);

                if (audioRef.current) {
                    audioRef.current.src = audioUrl;
                }

                setHasRecording(true);
                setIsRecording(false);

                // Arrêter le stream
                if (streamRef.current) {
                    streamRef.current.getTracks().forEach(track => track.stop());
                }
            };

            // Commencer l'enregistrement
            mediaRecorder.start(100); // Chunk de 100ms
            setIsRecording(true);
            setDuration(0);

            // Timer pour la durée
            timerRef.current = setInterval(() => {
                setDuration(prev => prev + 1);
            }, 1000);

            console.log('[VoiceRecorder] Enregistrement démarré avec', options.mimeType);

        } catch (error) {
            console.error('[VoiceRecorder] Erreur accès microphone:', error);
            setPermissionDenied(true);

            // Message d'erreur plus détaillé
            if (error instanceof Error) {
                if (error.name === 'NotAllowedError') {
                    console.log('[VoiceRecorder] Permission microphone refusée');
                } else if (error.name === 'NotFoundError') {
                    console.log('[VoiceRecorder] Aucun microphone trouvé');
                }
            }
        }
    };

    // Arrêter l'enregistrement
    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
            }
        }
    };

    // Lecture/pause de l'aperçu
    const togglePlayback = () => {
        if (!audioRef.current) return;

        if (isPlaying) {
            audioRef.current.pause();
            setIsPlaying(false);
        } else {
            audioRef.current.play();
            setIsPlaying(true);
        }
    };

    // Gérer la fin de lecture
    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        const handleEnded = () => setIsPlaying(false);
        audio.addEventListener('ended', handleEnded);

        return () => audio.removeEventListener('ended', handleEnded);
    }, [hasRecording]);

    // Envoyer l'enregistrement
    const sendRecording = async () => {
        if (!hasRecording || !audioRef.current) return;

        setIsUploading(true);

        try {
            // Récréer le blob à partir des chunks
            const mimeType = mediaRecorderRef.current?.mimeType || 'audio/webm';
            const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });

            // Upload vers l'API
            const formData = new FormData();
            formData.append('audio', audioBlob, `recording-${Date.now()}.webm`);

            const response = await fetch('/api/upload/voice', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                throw new Error(`Upload failed: ${response.status}`);
            }

            const result = await response.json();

            console.log('[VoiceRecorder] Upload réussi:', result);

            // Envoyer le message vocal
            onSend(result.url, {
                fileName: result.fileName,
                fileSize: result.fileSize,
                mimeType: result.mimeType,
                duration: Math.max(duration, result.duration) // Utiliser la vraie durée ou celle mesurée
            });

            // Nettoyer
            cleanup();

        } catch (error) {
            console.error('[VoiceRecorder] Erreur upload:', error);
        } finally {
            setIsUploading(false);
        }
    };

    // Annuler
    const handleCancel = () => {
        cleanup();
        onCancel();
    };

    // Formater la durée
    const formatDuration = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    if (!isVisible) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
                onClick={(e) => e.target === e.currentTarget && handleCancel()}
            >
                <motion.div
                    initial={{ scale: 0.9 }}
                    animate={{ scale: 1 }}
                    className="bg-white rounded-2xl p-6 w-full max-w-md mx-auto shadow-2xl"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-semibold text-gray-900">
                            {isRecording ? 'Enregistrement...' : hasRecording ? 'Aperçu' : 'Message vocal'}
                        </h3>
                        <button
                            onClick={handleCancel}
                            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                            <XMarkIcon className="w-5 h-5 text-gray-500" />
                        </button>
                    </div>

                    {/* Permission refusée */}
                    {permissionDenied && (
                        <div className="text-center py-8">
                            <MicrophoneIcon className="w-16 h-16 text-red-400 mx-auto mb-4" />
                            <p className="text-red-600 mb-4">
                                Accès au microphone refusé
                            </p>
                            <p className="text-sm text-gray-500 mb-4">
                                Autorisez l'accès au microphone dans votre navigateur pour enregistrer des messages vocaux.
                            </p>
                            <button
                                onClick={startRecording}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                            >
                                Réessayer
                            </button>
                        </div>
                    )}

                    {/* Interface d'enregistrement */}
                    {!permissionDenied && (
                        <>
                            {/* Durée */}
                            <div className="text-center mb-6">
                                <div className="text-2xl font-mono text-gray-700 mb-2">
                                    {formatDuration(duration)}
                                </div>

                                {/* Visualiseur d'enregistrement */}
                                {isRecording && (
                                    <div className="flex items-center justify-center space-x-1 h-8 mb-4">
                                        {[...Array(20)].map((_, i) => (
                                            <motion.div
                                                key={i}
                                                className="w-1 bg-red-500 rounded-full"
                                                animate={{
                                                    height: [4, Math.random() * 24 + 4, 4],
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
                            </div>

                            {/* Contrôles d'enregistrement */}
                            {!hasRecording && (
                                <div className="flex justify-center mb-6">
                                    {!isRecording ? (
                                        <button
                                            onClick={startRecording}
                                            className="w-16 h-16 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center transition-colors shadow-lg"
                                        >
                                            <MicrophoneIconSolid className="w-8 h-8" />
                                        </button>
                                    ) : (
                                        <button
                                            onClick={stopRecording}
                                            className="w-16 h-16 bg-gray-600 hover:bg-gray-700 text-white rounded-full flex items-center justify-center transition-colors shadow-lg"
                                        >
                                            <StopIcon className="w-8 h-8" />
                                        </button>
                                    )}
                                </div>
                            )}

                            {/* Contrôles de lecture et envoi */}
                            {hasRecording && (
                                <>
                                    <div className="flex justify-center space-x-4 mb-6">
                                        <button
                                            onClick={togglePlayback}
                                            className="w-12 h-12 bg-blue-500 hover:bg-blue-600 text-white rounded-full flex items-center justify-center transition-colors"
                                        >
                                            {isPlaying ? (
                                                <PauseIcon className="w-6 h-6" />
                                            ) : (
                                                <PlayIcon className="w-6 h-6 ml-1" />
                                            )}
                                        </button>
                                    </div>

                                    <div className="flex space-x-3">
                                        <button
                                            onClick={handleCancel}
                                            className="flex-1 py-3 px-4 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors"
                                        >
                                            Recommencer
                                        </button>
                                        <button
                                            onClick={sendRecording}
                                            disabled={isUploading}
                                            className="flex-1 py-3 px-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                                        >
                                            {isUploading ? (
                                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            ) : (
                                                <>
                                                    <PaperAirplaneIcon className="w-5 h-5" />
                                                    <span>Envoyer</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </>
                            )}
                        </>
                    )}

                    {/* Élément audio caché pour la lecture */}
                    <audio ref={audioRef} className="hidden" />
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}

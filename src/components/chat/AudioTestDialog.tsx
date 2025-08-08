'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    MicrophoneIcon,
    SpeakerWaveIcon,
    XMarkIcon,
    CheckCircleIcon,
    ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

interface AudioTestDialogProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function AudioTestDialog({ isOpen, onClose }: AudioTestDialogProps) {
    const [micTest, setMicTest] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
    const [speakerTest, setSpeakerTest] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
    const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
    const [permissions, setPermissions] = useState<{
        microphone: PermissionState | 'unknown';
        camera: PermissionState | 'unknown';
    }>({
        microphone: 'unknown',
        camera: 'unknown'
    });

    const streamRef = useRef<MediaStream | null>(null);
    const audioRef = useRef<HTMLAudioElement>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const [audioLevel, setAudioLevel] = useState(0);

    // Charger les informations initiales
    useEffect(() => {
        if (isOpen) {
            loadAudioDevices();
            checkPermissions();
        }
    }, [isOpen]);

    const loadAudioDevices = async () => {
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            setAudioDevices(devices.filter(d => d.kind === 'audioinput' || d.kind === 'audiooutput'));
        } catch (error) {
            console.error('[AudioTest] Erreur lors du chargement des dispositifs:', error);
        }
    };

    const checkPermissions = async () => {
        try {
            const micPerm = await navigator.permissions.query({ name: 'microphone' as PermissionName });
            setPermissions(prev => ({ ...prev, microphone: micPerm.state }));
        } catch {
            setPermissions(prev => ({ ...prev, microphone: 'unknown' }));
        }
    };

    const testMicrophone = async () => {
        setMicTest('testing');
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            });

            streamRef.current = stream;

            // Analyser le niveau audio
            audioContextRef.current = new AudioContext();
            analyserRef.current = audioContextRef.current.createAnalyser();
            const source = audioContextRef.current.createMediaStreamSource(stream);
            source.connect(analyserRef.current);

            analyserRef.current.fftSize = 256;
            const bufferLength = analyserRef.current.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);

            const updateAudioLevel = () => {
                if (analyserRef.current && micTest === 'testing') {
                    analyserRef.current.getByteFrequencyData(dataArray);
                    const average = dataArray.reduce((a, b) => a + b) / bufferLength;
                    setAudioLevel(average);
                    requestAnimationFrame(updateAudioLevel);
                }
            };

            updateAudioLevel();
            setMicTest('success');

            // Arrêter le test après 5 secondes
            setTimeout(() => {
                if (micTest === 'testing' || micTest === 'success') {
                    stopMicTest();
                }
            }, 5000);

        } catch (error) {
            console.error('[AudioTest] Erreur microphone:', error);
            setMicTest('error');
        }
    };

    const stopMicTest = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (audioContextRef.current) {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }
        setMicTest('idle');
        setAudioLevel(0);
    };

    const testSpeaker = async () => {
        setSpeakerTest('testing');
        try {
            // Jouer un son de test
            const audioContext = new AudioContext();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            oscillator.frequency.value = 440; // La (440 Hz)
            gainNode.gain.value = 0.1;

            oscillator.start();
            oscillator.stop(audioContext.currentTime + 1);

            setSpeakerTest('success');

            setTimeout(() => {
                setSpeakerTest('idle');
            }, 2000);

        } catch (error) {
            console.error('[AudioTest] Erreur haut-parleur:', error);
            setSpeakerTest('error');
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'success':
                return <CheckCircleIcon className="w-5 h-5 text-green-600" />;
            case 'error':
                return <ExclamationTriangleIcon className="w-5 h-5 text-red-600" />;
            case 'testing':
                return (
                    <motion.div
                        className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    />
                );
            default:
                return null;
        }
    };

    const getPermissionStatus = (state: PermissionState | 'unknown') => {
        switch (state) {
            case 'granted':
                return <span className="text-green-600">✅ Accordée</span>;
            case 'denied':
                return <span className="text-red-600">❌ Refusée</span>;
            case 'prompt':
                return <span className="text-yellow-600">⚠️ À demander</span>;
            default:
                return <span className="text-gray-600">❓ Inconnue</span>;
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                className="fixed inset-0 bg-black bg-opacity-50 z-[10000] flex items-center justify-center p-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
            >
                <motion.div
                    className="bg-white rounded-lg shadow-xl max-w-md w-full p-6"
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                >
                    {/* En-tête */}
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-semibold text-gray-900">
                            🔧 Test Audio
                        </h3>
                        <button
                            onClick={onClose}
                            className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                        >
                            <XMarkIcon className="w-5 h-5 text-gray-500" />
                        </button>
                    </div>

                    {/* Permissions */}
                    <div className="mb-6">
                        <h4 className="font-medium text-gray-900 mb-3">📋 Permissions</h4>
                        <div className="space-y-2 text-sm">
                            <div className="flex items-center justify-between">
                                <span>Microphone:</span>
                                {getPermissionStatus(permissions.microphone)}
                            </div>
                        </div>
                    </div>

                    {/* Test du microphone */}
                    <div className="mb-6">
                        <h4 className="font-medium text-gray-900 mb-3">🎤 Test Microphone</h4>
                        <div className="flex items-center space-x-3">
                            <button
                                onClick={micTest === 'testing' ? stopMicTest : testMicrophone}
                                disabled={micTest === 'error'}
                                className="flex items-center space-x-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white rounded-lg transition-colors"
                            >
                                <MicrophoneIcon className="w-4 h-4" />
                                <span>{micTest === 'testing' ? 'Arrêter' : 'Tester'}</span>
                            </button>
                            {getStatusIcon(micTest)}
                        </div>

                        {/* Niveau audio */}
                        {micTest === 'testing' && (
                            <div className="mt-3">
                                <div className="flex items-center space-x-2">
                                    <span className="text-sm text-gray-600">Niveau:</span>
                                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                                        <div
                                            className="bg-green-500 h-2 rounded-full transition-all duration-100"
                                            style={{ width: `${Math.min(100, audioLevel)}%` }}
                                        />
                                    </div>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">
                                    Parlez dans votre microphone pour voir le niveau
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Test du haut-parleur */}
                    <div className="mb-6">
                        <h4 className="font-medium text-gray-900 mb-3">🔊 Test Haut-parleur</h4>
                        <div className="flex items-center space-x-3">
                            <button
                                onClick={testSpeaker}
                                disabled={speakerTest === 'testing'}
                                className="flex items-center space-x-2 px-4 py-2 bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white rounded-lg transition-colors"
                            >
                                <SpeakerWaveIcon className="w-4 h-4" />
                                <span>Tester</span>
                            </button>
                            {getStatusIcon(speakerTest)}
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                            Vous devriez entendre un bip d'une seconde
                        </p>
                    </div>

                    {/* Dispositifs audio */}
                    <div className="mb-6">
                        <h4 className="font-medium text-gray-900 mb-3">🎧 Dispositifs Détectés</h4>
                        <div className="space-y-1 text-sm max-h-32 overflow-y-auto">
                            {audioDevices.length === 0 ? (
                                <p className="text-gray-500">Aucun dispositif détecté</p>
                            ) : (
                                audioDevices.map((device, index) => (
                                    <div key={index} className="flex items-center justify-between py-1">
                                        <span className="truncate">
                                            {device.label || `${device.kind} ${index + 1}`}
                                        </span>
                                        <span className="text-xs text-gray-500 ml-2">
                                            {device.kind === 'audioinput' ? '🎤' : '🔊'}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end space-x-3">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                        >
                            Fermer
                        </button>
                        <button
                            onClick={() => window.location.reload()}
                            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
                        >
                            Actualiser Page
                        </button>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}

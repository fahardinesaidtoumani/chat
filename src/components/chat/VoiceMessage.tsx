'use client';

import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
    PlayIcon,
    PauseIcon,
    SpeakerWaveIcon,
    ArrowDownTrayIcon
} from '@heroicons/react/24/outline';
import { PlayIcon as PlayIconSolid } from '@heroicons/react/24/solid';

interface VoiceMessageProps {
    audioUrl: string;
    duration?: number;
    fileName?: string;
    fileSize?: number;
    isOwn: boolean;
    className?: string;
}

export function VoiceMessage({
    audioUrl,
    duration = 0,
    fileName,
    fileSize,
    isOwn,
    className = ''
}: VoiceMessageProps) {
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [audioDuration, setAudioDuration] = useState(duration);
    const [isLoaded, setIsLoaded] = useState(false);
    const [hasError, setHasError] = useState(false);

    const audioRef = useRef<HTMLAudioElement | null>(null);
    const progressRef = useRef<HTMLDivElement | null>(null);
    const waveformRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        const handleLoadedMetadata = () => {
            setAudioDuration(audio.duration);
            setIsLoaded(true);
            setHasError(false);
        };

        const handleTimeUpdate = () => {
            setCurrentTime(audio.currentTime);
        };

        const handleEnded = () => {
            setIsPlaying(false);
            setCurrentTime(0);
        };

        const handleError = (e: Event) => {
            console.error('[VoiceMessage] Erreur de lecture audio:', e);
            setHasError(true);
            setIsLoaded(false);
        };

        const handleCanPlay = () => {
            setIsLoaded(true);
            setHasError(false);
        };

        audio.addEventListener('loadedmetadata', handleLoadedMetadata);
        audio.addEventListener('timeupdate', handleTimeUpdate);
        audio.addEventListener('ended', handleEnded);
        audio.addEventListener('error', handleError);
        audio.addEventListener('canplay', handleCanPlay);

        return () => {
            audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
            audio.removeEventListener('timeupdate', handleTimeUpdate);
            audio.removeEventListener('ended', handleEnded);
            audio.removeEventListener('error', handleError);
            audio.removeEventListener('canplay', handleCanPlay);
        };
    }, [audioUrl]);

    const togglePlayPause = async () => {
        const audio = audioRef.current;
        if (!audio || hasError) return;

        try {
            if (isPlaying) {
                audio.pause();
                setIsPlaying(false);
            } else {
                // Redémarrer si terminé
                if (audio.ended) {
                    audio.currentTime = 0;
                }

                await audio.play();
                setIsPlaying(true);
            }
        } catch (error) {
            console.error('[VoiceMessage] Erreur lecture:', error);
            setHasError(true);
        }
    };

    const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
        const audio = audioRef.current;
        const progressBar = progressRef.current;
        if (!audio || !progressBar || !isLoaded) return;

        const rect = progressBar.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const progressBarWidth = rect.width;
        const clickRatio = clickX / progressBarWidth;

        const newTime = clickRatio * audioDuration;
        audio.currentTime = newTime;
        setCurrentTime(newTime);
    };

    const formatTime = (time: number) => {
        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    const formatFileSize = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    };

    const downloadAudio = () => {
        const link = document.createElement('a');
        link.href = audioUrl;
        link.download = fileName || 'message-vocal.webm';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const progressPercentage = audioDuration > 0 ? (currentTime / audioDuration) * 100 : 0;

    // Générer des barres aléatoires pour simuler une forme d'onde
    const generateRandomBars = () => {
        const bars = [];
        const count = 20;

        for (let i = 0; i < count; i++) {
            const height = 15 + Math.random() * 25;
            bars.push(
                <div
                    key={i}
                    className={`w-1 mx-px rounded-full ${(progressPercentage / 100) * count > i
                            ? isOwn ? 'bg-white' : 'bg-blue-500'
                            : isOwn ? 'bg-white/30' : 'bg-gray-300'
                        }`}
                    style={{ height: `${height}%` }}
                />
            );
        }

        return bars;
    };

    return (
        <div className={`flex items-center space-x-3 w-full min-w-[180px] max-w-[240px] p-1 ${isPlaying ? 'voice-message-playing' : ''}`}>
            {/* Audio element caché */}
            <audio
                ref={audioRef}
                src={audioUrl}
                preload="metadata"
            />

            {/* Bouton Play/Pause */}
            <button
                onClick={togglePlayPause}
                className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-all ${isOwn
                        ? isPlaying ? 'bg-white text-blue-600' : 'bg-white/80 text-blue-500 hover:bg-white'
                        : isPlaying ? 'bg-blue-600 text-white' : 'bg-blue-500 text-white hover:bg-blue-600'
                    }`}
            >
                {isPlaying ? (
                    <PauseIcon className="h-4 w-4" />
                ) : (
                    <PlayIcon className="h-4 w-4" />
                )}
            </button>

            <div className="flex-grow">
                {/* Waveform visuelle et barre de progression */}
                <div
                    ref={waveformRef}
                    className="relative h-10 flex items-center"
                >
                    <div className="absolute w-full h-full flex items-center">
                        {generateRandomBars()}
                    </div>
                </div>

                {/* Temps */}
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(audioDuration)}</span>
                </div>
            </div>
        </div>
    );
}

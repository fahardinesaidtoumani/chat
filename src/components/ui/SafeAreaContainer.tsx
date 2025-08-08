'use client';

import React from 'react';
import { useSafeArea } from '@/hooks/useSafeArea';

// Fonction utilitaire pour combiner les classes CSS
function cn(...classes: (string | undefined)[]) {
    return classes.filter(Boolean).join(' ');
}

interface SafeAreaContainerProps {
    children: React.ReactNode;
    className?: string;
    enableTop?: boolean;
    enableBottom?: boolean;
    enableLeft?: boolean;
    enableRight?: boolean;
    adaptToKeyboard?: boolean;
    keyboardOffset?: number;
}

export function SafeAreaContainer({
    children,
    className,
    enableTop = true,
    enableBottom = true,
    enableLeft = true,
    enableRight = true,
    adaptToKeyboard = false,
    keyboardOffset = 0,
}: SafeAreaContainerProps) {
    const { safeAreaInsets, isKeyboardOpen, visualHeight, height } = useSafeArea();

    const style: React.CSSProperties = {
        paddingTop: enableTop ? `max(${safeAreaInsets.top}px, env(safe-area-inset-top))` : undefined,
        paddingBottom: enableBottom
            ? adaptToKeyboard && isKeyboardOpen
                ? `${keyboardOffset}px`
                : `max(${safeAreaInsets.bottom}px, env(safe-area-inset-bottom))`
            : undefined,
        paddingLeft: enableLeft ? `max(${safeAreaInsets.left}px, env(safe-area-inset-left))` : undefined,
        paddingRight: enableRight ? `max(${safeAreaInsets.right}px, env(safe-area-inset-right))` : undefined,
        height: adaptToKeyboard ? `${visualHeight}px` : undefined,
    };

    return (
        <div
            className={cn('w-full', className)}
            style={style}
        >
            {children}
        </div>
    );
}

// Composant spécialisé pour la zone de saisie de message
export function ChatInputSafeArea({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    const { isKeyboardOpen, visualHeight, height } = useSafeArea();

    const style: React.CSSProperties = {
        position: 'fixed',
        bottom: isKeyboardOpen ? 0 : 'max(20px, env(safe-area-inset-bottom))', // Remonte plus haut quand pas de clavier
        left: 0,
        right: 0,
        zIndex: 50,
        // Ajustement dynamique selon l'état du clavier
        transform: isKeyboardOpen
            ? `translateY(${Math.min(0, visualHeight - height)}px)`
            : 'translateY(0)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    };

    return (
        <div
            className={cn(
                'w-full',
                // Padding de base pour les safe areas
                'pb-[max(16px,env(safe-area-inset-bottom))]',
                'pl-[max(16px,env(safe-area-inset-left))]',
                'pr-[max(16px,env(safe-area-inset-right))]',
                className
            )}
            style={style}
        >
            {children}
        </div>
    );
}

// Composant pour les conteneurs de messages qui s'adaptent au clavier
export function MessagesContainer({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    const { isKeyboardOpen, visualHeight, height } = useSafeArea();

    const style: React.CSSProperties = {
        // Hauteur ajustée selon l'état du clavier et les overlays navigateur
        height: isKeyboardOpen
            ? `${visualHeight - 140}px` // 140px pour l'input + marge plus généreuse
            : `calc(100vh - 160px - env(safe-area-inset-top) - env(safe-area-inset-bottom))`, // Plus de marge pour les overlays
        maxHeight: isKeyboardOpen
            ? `${visualHeight - 120}px`
            : `calc(100vh - 140px - env(safe-area-inset-top) - env(safe-area-inset-bottom))`,
    };

    return (
        <div
            className={cn(
                'flex-1 overflow-y-auto',
                'pt-[max(60px,env(safe-area-inset-top))]', // Espace pour header
                'px-4 space-y-3',
                'transition-all duration-300 ease-in-out',
                className
            )}
            style={style}
        >
            {children}
        </div>
    );
}

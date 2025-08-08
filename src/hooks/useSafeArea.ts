'use client';

import { useEffect, useState } from 'react';

export interface SafeAreaInsets {
    top: number;
    bottom: number;
    left: number;
    right: number;
}

export interface ViewportInfo {
    height: number;
    visualHeight: number;
    isKeyboardOpen: boolean;
    safeAreaInsets: SafeAreaInsets;
}

export function useSafeArea() {
    const [viewportInfo, setViewportInfo] = useState<ViewportInfo>({
        height: typeof window !== 'undefined' ? window.innerHeight : 0,
        visualHeight: typeof window !== 'undefined' ? window.visualViewport?.height || window.innerHeight : 0,
        isKeyboardOpen: false,
        safeAreaInsets: {
            top: 0,
            bottom: 0,
            left: 0,
            right: 0,
        },
    });

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const updateViewportInfo = () => {
            const root = document.documentElement;
            const computedStyle = getComputedStyle(root);

            // Récupération des safe area insets CSS
            const safeAreaInsets = {
                top: parseInt(computedStyle.getPropertyValue('--safe-area-inset-top') || '0'),
                bottom: parseInt(computedStyle.getPropertyValue('--safe-area-inset-bottom') || '0'),
                left: parseInt(computedStyle.getPropertyValue('--safe-area-inset-left') || '0'),
                right: parseInt(computedStyle.getPropertyValue('--safe-area-inset-right') || '0'),
            };

            const height = window.innerHeight;
            const visualHeight = window.visualViewport?.height || height;

            // Détection du clavier (différence significative entre height et visualHeight)
            const isKeyboardOpen = height - visualHeight > 150;

            setViewportInfo({
                height,
                visualHeight,
                isKeyboardOpen,
                safeAreaInsets,
            });

            // Mise à jour des variables CSS personnalisées pour utilisation globale
            root.style.setProperty('--viewport-height', `${height}px`);
            root.style.setProperty('--visual-viewport-height', `${visualHeight}px`);
            root.style.setProperty('--keyboard-height', `${Math.max(0, height - visualHeight)}px`);
            root.style.setProperty('--is-keyboard-open', isKeyboardOpen ? '1' : '0');
        };

        // Configuration initiale des variables CSS pour les safe areas
        const root = document.documentElement;
        root.style.setProperty('--safe-area-inset-top', 'env(safe-area-inset-top)');
        root.style.setProperty('--safe-area-inset-bottom', 'env(safe-area-inset-bottom)');
        root.style.setProperty('--safe-area-inset-left', 'env(safe-area-inset-left)');
        root.style.setProperty('--safe-area-inset-right', 'env(safe-area-inset-right)');

        // Mise à jour initiale
        updateViewportInfo();

        // Écouteurs d'événements
        window.addEventListener('resize', updateViewportInfo);
        window.addEventListener('orientationchange', updateViewportInfo);

        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', updateViewportInfo);
            window.visualViewport.addEventListener('scroll', updateViewportInfo);
        }

        // Nettoyage
        return () => {
            window.removeEventListener('resize', updateViewportInfo);
            window.removeEventListener('orientationchange', updateViewportInfo);

            if (window.visualViewport) {
                window.visualViewport.removeEventListener('resize', updateViewportInfo);
                window.visualViewport.removeEventListener('scroll', updateViewportInfo);
            }
        };
    }, []);

    return viewportInfo;
}

export function useKeyboardHeight() {
    const { height, visualHeight, isKeyboardOpen } = useSafeArea();
    return {
        keyboardHeight: Math.max(0, height - visualHeight),
        isKeyboardOpen,
    };
}

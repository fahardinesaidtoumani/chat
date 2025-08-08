'use client'

import { useEffect } from 'react'

export default function MobileOnlyRedirect() {
    useEffect(() => {
        // Fonction pour détecter si l'appareil est mobile
        const isMobileDevice = () => {
            // Vérification basée sur l'agent utilisateur
            const userAgent = navigator.userAgent.toLowerCase()
            const mobileKeywords = [
                'android', 'webos', 'iphone', 'ipad', 'ipod',
                'blackberry', 'windows phone', 'mobile'
            ]

            const isMobileUA = mobileKeywords.some(keyword =>
                userAgent.includes(keyword)
            )

            // Vérification basée sur la taille d'écran (largeur < 768px considérée comme mobile)
            const isMobileScreen = window.innerWidth < 768

            // Vérification basée sur le support tactile
            const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0

            // L'appareil est considéré comme mobile si au moins deux conditions sont vraies
            const conditions = [isMobileUA, isMobileScreen, isTouchDevice]
            const trueConditions = conditions.filter(Boolean).length

            return trueConditions >= 2 || isMobileUA
        }

        // Rediriger vers Google si ce n'est pas un appareil mobile
        if (!isMobileDevice()) {
            window.location.href = 'https://google.com'
        }
    }, [])

    return null // Ce composant ne rend rien
}

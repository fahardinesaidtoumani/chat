'use client'

import { useEffect } from 'react'

export function SafeAreaProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Configuration minimale pour le viewport mobile
    const viewport = document.querySelector('meta[name="viewport"]')
    if (viewport) {
      viewport.setAttribute('content',
        'width=device-width, initial-scale=1, viewport-fit=cover'
      )
    }

    // Ajouter une classe mobile simple
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
    if (isMobile) {
      document.body.classList.add('mobile-device')
    }
  }, [])

  return <>{children}</>
}
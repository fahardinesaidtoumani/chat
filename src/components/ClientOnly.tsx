'use client'

import { useState, useEffect, ReactNode } from 'react'

interface ClientOnlyProps {
    children: ReactNode
    fallback?: ReactNode
}

/**
 * Composant qui s'assure que le contenu ne s'affiche qu'après l'hydratation
 * Évite complètement les erreurs d'hydratation
 */
export function ClientOnly({ children, fallback = null }: ClientOnlyProps) {
    const [hasMounted, setHasMounted] = useState(false)

    useEffect(() => {
        setHasMounted(true)
    }, [])

    if (!hasMounted) {
        return <>{fallback}</>
    }

    return <>{children}</>
}

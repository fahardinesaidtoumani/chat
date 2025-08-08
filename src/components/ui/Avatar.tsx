'use client'

import { User } from '@/types'

interface AvatarProps {
    user: User | { username: string; displayName?: string; avatar?: string }
    size?: 'small' | 'medium' | 'large'
    className?: string
}

export function Avatar({ user, size = 'medium', className = '' }: AvatarProps) {
    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map(n => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2)
    }

    const sizeClasses = {
        small: 'w-8 h-8 text-xs',
        medium: 'w-10 h-10 text-sm',
        large: 'w-12 h-12 text-lg'
    }

    const displayName = user.displayName || user.username

    if (user.avatar) {
        return (
            <img
                src={user.avatar}
                alt="Avatar"
                className={`${sizeClasses[size]} rounded-full object-cover border-2 border-white/20 ${className}`}
            />
        )
    }

    return (
        <div className={`${sizeClasses[size]} rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-semibold border-2 border-white/20 ${className}`}>
            {getInitials(displayName)}
        </div>
    )
}

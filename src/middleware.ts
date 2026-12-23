import { NextRequest, NextResponse } from 'next/server'

const diagnosticRoutePrefixes = [
    'test',
    'debug',
    'cleanup',
    'reset',
    'fix-',
    'generate-keys',
]

export function middleware(request: NextRequest) {
    if (process.env.NODE_ENV === 'production') {
        const route = request.nextUrl.pathname.slice('/api/notifications/'.length)
        if (diagnosticRoutePrefixes.some(prefix => route === prefix || route.startsWith(`${prefix}/`) || route.startsWith(`${prefix}-`))) {
            return NextResponse.json({ error: 'Route non disponible en production' }, { status: 404 })
        }
    }

    return NextResponse.next()
}

export const config = {
    matcher: '/api/notifications/:path*',
}

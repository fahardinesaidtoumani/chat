import type { NextRequest } from 'next/server'
import { getSessionUserIdFromCookieHeader } from './session'

export function getAuthenticatedUserId(request: NextRequest): string | null {
  return getSessionUserIdFromCookieHeader(request.headers.get('cookie'))
}

export const SESSION_COOKIE_NAME: string
export const SESSION_TTL_SECONDS: number
export function createSessionToken(userId: string): string
export function verifySessionToken(token: string | null | undefined): string | null
export function getSessionUserIdFromCookieHeader(cookieHeader: string | null | undefined): string | null

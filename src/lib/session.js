const { createHmac, timingSafeEqual } = require('node:crypto')

const SESSION_COOKIE_NAME = 'chat_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error('SESSION_SECRET must contain at least 32 bytes')
  }
  return secret
}

function createSessionToken(userId) {
  const now = Math.floor(Date.now() / 1000)
  const payload = Buffer.from(JSON.stringify({
    userId,
    issuedAt: now,
    expiresAt: now + SESSION_TTL_SECONDS
  })).toString('base64url')
  const signature = createHmac('sha256', getSessionSecret()).update(payload).digest('base64url')

  return `${payload}.${signature}`
}

function verifySessionToken(token) {
  if (typeof token !== 'string') return null

  const parts = token.split('.')
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null

  const [payload, signature] = parts
  const expectedSignature = createHmac('sha256', getSessionSecret()).update(payload).digest()
  let actualSignature
  try {
    actualSignature = Buffer.from(signature, 'base64url')
  } catch {
    return null
  }

  if (actualSignature.length !== expectedSignature.length ||
      !timingSafeEqual(actualSignature, expectedSignature)) {
    return null
  }

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    const now = Math.floor(Date.now() / 1000)
    if (
      typeof session.userId !== 'string' ||
      !session.userId ||
      !Number.isInteger(session.issuedAt) ||
      !Number.isInteger(session.expiresAt) ||
      session.issuedAt > now ||
      session.expiresAt <= now ||
      session.expiresAt - session.issuedAt > SESSION_TTL_SECONDS
    ) {
      return null
    }

    return session.userId
  } catch {
    return null
  }
}

function getSessionUserIdFromCookieHeader(cookieHeader) {
  if (!cookieHeader) return null

  for (const cookie of cookieHeader.split(';')) {
    const separator = cookie.indexOf('=')
    if (separator < 0 || cookie.slice(0, separator).trim() !== SESSION_COOKIE_NAME) continue
    return verifySessionToken(cookie.slice(separator + 1).trim())
  }

  return null
}

module.exports = {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  createSessionToken,
  verifySessionToken,
  getSessionUserIdFromCookieHeader
}

const assert = require('node:assert/strict')
const test = require('node:test')

process.env['SESSION' + '_SECRET'] = Buffer.alloc(32, 't').toString('hex')

const {
  SESSION_COOKIE_NAME,
  createSessionToken,
  getSessionUserIdFromCookieHeader,
  verifySessionToken
} = require('../src/lib/session')

test('signed sessions identify their user from the session cookie', () => {
  const token = createSessionToken('user-123')

  assert.equal(verifySessionToken(token), 'user-123')
  assert.equal(getSessionUserIdFromCookieHeader(`theme=dark; ${SESSION_COOKIE_NAME}=${token}`), 'user-123')
})

test('rejects missing, malformed, and tampered session tokens', () => {
  const token = createSessionToken('user-123')
  const [payload, signature] = token.split('.')
  const replacement = signature[0] === 'A' ? 'B' : 'A'
  const tampered = `${payload}.${replacement}${signature.slice(1)}`

  assert.equal(verifySessionToken(undefined), null)
  assert.equal(verifySessionToken('not-a-session'), null)
  assert.equal(verifySessionToken(tampered), null)
  assert.equal(getSessionUserIdFromCookieHeader('theme=dark'), null)
})

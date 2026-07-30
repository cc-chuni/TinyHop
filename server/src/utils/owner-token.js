import crypto from 'node:crypto'

export const OWNER_LIFETIME_MS = 365 * 24 * 60 * 60 * 1000

export function createOwnerToken() {
  return crypto.randomBytes(32).toString('base64url')
}

export function hashOwnerToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export function ownerExpiry(from = new Date()) {
  return new Date(from.getTime() + OWNER_LIFETIME_MS)
}

export function readCookie(cookieHeader, name) {
  if (!cookieHeader) return undefined

  for (const entry of cookieHeader.split(';')) {
    const [rawName, ...rawValue] = entry.trim().split('=')
    if (rawName === name) return decodeURIComponent(rawValue.join('='))
  }

  return undefined
}

export function ownerCookieOptions({ isProduction, expiresAt }) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    expires: expiresAt,
    path: '/',
  }
}

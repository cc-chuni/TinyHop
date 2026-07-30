import {
  createOwnerToken,
  hashOwnerToken,
  ownerCookieOptions,
  ownerExpiry,
  readCookie,
} from '../utils/owner-token.js'
import { HttpError } from '../utils/http-error.js'

export function createOwnerService({ prisma, env }) {
  async function findFromRequest(request) {
    const token = readCookie(request.headers.cookie, env.ownerCookieName)
    if (!token) return null

    const owner = await prisma.anonymousOwner.findUnique({
      where: { tokenHash: hashOwnerToken(token) },
    })

    if (!owner || owner.expiresAt <= new Date()) return null
    return { owner, token }
  }

  function createCredential() {
    const token = createOwnerToken()
    return {
      token,
      tokenHash: hashOwnerToken(token),
      expiresAt: ownerExpiry(),
    }
  }

  function setCookie(response, credential) {
    response.cookie(
      env.ownerCookieName,
      credential.token,
      ownerCookieOptions({ isProduction: env.isProduction, expiresAt: credential.expiresAt }),
    )
  }

  async function renew(ownerCredential, response) {
    const expiresAt = ownerExpiry()
    await prisma.anonymousOwner.update({
      where: { id: ownerCredential.owner.id },
      data: { expiresAt },
    })
    setCookie(response, { token: ownerCredential.token, expiresAt })
    return expiresAt
  }

  async function findOwnedLink(ownerId, id) {
    const link = await prisma.shortLink.findFirst({
      where: { id, ownerId, deletedAt: null },
    })
    if (!link) throw new HttpError(404, 'LINK_NOT_FOUND', '找不到此短網址。')
    return link
  }

  return { createCredential, findFromRequest, findOwnedLink, renew, setCookie }
}

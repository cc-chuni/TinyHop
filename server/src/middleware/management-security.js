import { HttpError } from '../utils/http-error.js'

export function requireTrustedMutationOrigin(env) {
  const trustedOrigins = new Set(env.trustedOrigins)

  return (request, _response, next) => {
    const origin = request.get('origin')
    if (origin && !trustedOrigins.has(origin)) {
      next(new HttpError(403, 'UNTRUSTED_ORIGIN', '此操作的來源不受信任。'))
      return
    }

    if (!request.is('application/json')) {
      next(new HttpError(415, 'JSON_REQUIRED', '此操作只接受 JSON。'))
      return
    }

    next()
  }
}

export function requireOwner(ownerService) {
  return async (request, _response, next) => {
    try {
      const ownerCredential = await ownerService.findFromRequest(request)
      if (!ownerCredential) {
        next(new HttpError(401, 'OWNER_AUTH_REQUIRED', '需要有效的匿名管理身份。'))
        return
      }

      request.ownerCredential = ownerCredential
      next()
    } catch (error) {
      next(error)
    }
  }
}

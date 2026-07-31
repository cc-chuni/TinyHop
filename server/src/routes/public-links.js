import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { RESERVED_ALIASES, aliasSchema, unlockLinkSchema } from '../validators/links.js'
import { HttpError } from '../utils/http-error.js'
import { validate } from '../middleware/validate.js'

const reservedAliases = new Set(RESERVED_ALIASES)

export function createPublicLinksRouter({ linkService, renderClient }) {
  const router = Router()
  const unlockLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_request, response) => {
      response.status(429).json({
        error: { code: 'RATE_LIMITED', message: '密碼嘗試次數過多，請稍後再試。' },
      })
    },
  })

  router.get('/api/public/links/:alias', async (request, response, next) => {
    try {
      const parsed = aliasSchema.safeParse(request.params.alias)
      if (!parsed.success || reservedAliases.has(parsed.data)) {
        throw new HttpError(404, 'LINK_UNAVAILABLE', '此連結目前無法使用。')
      }
      const link = await linkService.resolvePublic(parsed.data)
      response.json({ data: { alias: link.alias, requiresPassword: Boolean(link.passwordHash) } })
    } catch (error) {
      next(error)
    }
  })

  router.post(
    '/api/public/links/:alias/unlock',
    unlockLimiter,
    validate(unlockLinkSchema),
    async (request, response, next) => {
      try {
        const parsed = aliasSchema.safeParse(request.params.alias)
        if (!parsed.success || reservedAliases.has(parsed.data)) {
          throw new HttpError(404, 'LINK_UNAVAILABLE', '此連結目前無法使用。')
        }
        const destinationUrl = await linkService.unlock(parsed.data, request.body.password)
        response.json({ data: { destinationUrl } })
      } catch (error) {
        next(error)
      }
    },
  )

  router.get('/:alias', async (request, response, next) => {
    const parsed = aliasSchema.safeParse(request.params.alias)
    if (!parsed.success || reservedAliases.has(parsed.data)) {
      next()
      return
    }

    try {
      const link = await linkService.resolvePublic(parsed.data)
      if (!link.passwordHash) {
        await linkService.incrementClickCount(parsed.data)
        response.redirect(302, link.originalUrl)
        return
      }
      if (renderClient) {
        renderClient(response)
        return
      }
      response.json({ data: { alias: link.alias, requiresPassword: true } })
    } catch (error) {
      if (error.code === 'LINK_UNAVAILABLE' && renderClient) {
        renderClient(response, 404)
        return
      }
      next(error)
    }
  })

  return router
}

import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { validate } from '../middleware/validate.js'
import { requireOwner, requireTrustedMutationOrigin } from '../middleware/management-security.js'
import {
  createLinkSchema,
  linkIdParamsSchema,
  listLinksQuerySchema,
  updateLinkStatusSchema,
} from '../validators/links.js'

export function createLinksRouter({ env, linkService, ownerService }) {
  const router = Router()
  const protectMutation = requireTrustedMutationOrigin(env)
  const createLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_request, response) => {
      response.status(429).json({
        error: { code: 'RATE_LIMITED', message: '建立短網址的次數過多，請稍後再試。' },
      })
    },
  })

  router.get('/', validate(listLinksQuerySchema, 'query'), async (request, response, next) => {
    try {
      const ownerCredential = await ownerService.findFromRequest(request)
      if (!ownerCredential) {
        response.json({
          data: { items: [], page: 1, pageSize: 20, totalItems: 0, totalPages: 0 },
        })
        return
      }

      const data = await linkService.list(ownerCredential.owner.id, request.validatedQuery)
      await ownerService.renew(ownerCredential, response)
      response.json({ data })
    } catch (error) {
      next(error)
    }
  })

  router.post('/', createLimiter, protectMutation, validate(createLinkSchema), async (request, response, next) => {
    try {
      const link = await linkService.create(request, response, request.body)
      response.status(201).json({ data: link })
    } catch (error) {
      next(error)
    }
  })

  router.patch(
    '/:id/status',
    protectMutation,
    requireOwner(ownerService),
    validate(linkIdParamsSchema, 'params'),
    validate(updateLinkStatusSchema),
    async (request, response, next) => {
      try {
        const link = await linkService.updateStatus(
          request.ownerCredential,
          request.params.id,
          request.body.isActive,
        )
        await ownerService.renew(request.ownerCredential, response)
        response.json({ data: linkService.toSafeLink(link) })
      } catch (error) {
        next(error)
      }
    },
  )

  router.delete(
    '/:id',
    protectMutation,
    requireOwner(ownerService),
    validate(linkIdParamsSchema, 'params'),
    async (request, response, next) => {
      try {
        await linkService.retire(request.ownerCredential, request.params.id)
        await ownerService.renew(request.ownerCredential, response)
        response.json({ data: { id: request.params.id, retired: true } })
      } catch (error) {
        next(error)
      }
    },
  )

  return router
}

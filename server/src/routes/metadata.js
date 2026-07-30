import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { validate } from '../middleware/validate.js'
import { metadataRequestSchema } from '../validators/links.js'

export function createMetadataRouter({ metadataService, protectMutation }) {
  const router = Router()
  const limiter = rateLimit({
    windowMs: 60_000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_request, response) => {
      response.status(429).json({
        error: { code: 'RATE_LIMITED', message: '取得頁面資訊的次數過多，請稍後再試。' },
      })
    },
  })

  router.post('/', limiter, protectMutation, validate(metadataRequestSchema), async (request, response, next) => {
    try {
      const metadata = await metadataService.retrieve(request.body.originalUrl)
      response.json({ data: metadata })
    } catch (error) {
      next(error)
    }
  })

  return router
}

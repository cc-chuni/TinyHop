import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { prisma as defaultPrisma } from './db/prisma.js'
import { createLinksRouter } from './routes/links.js'
import { createPublicLinksRouter } from './routes/public-links.js'
import { createMetadataRouter } from './routes/metadata.js'
import { createLinkService } from './services/link-service.js'
import { createOwnerService } from './services/owner-service.js'
import { loadEnv } from './config/env.js'
import { createMetadataService } from './services/metadata-service.js'
import { requireTrustedMutationOrigin } from './middleware/management-security.js'

const currentDir = path.dirname(fileURLToPath(import.meta.url))
const clientDist = path.resolve(currentDir, '../../client/dist')

export function createApp({ serveClient = true, prisma = defaultPrisma, env = loadEnv() } = {}) {
  const app = express()
  const ownerService = createOwnerService({ prisma, env })
  const linkService = createLinkService({ prisma, ownerService })
  const metadataService = createMetadataService()

  app.disable('x-powered-by')
  if (env.trustProxyHops > 0) app.set('trust proxy', env.trustProxyHops)
  app.use(express.json({ limit: '32kb' }))

  app.get('/api/health', (_request, response) => {
    response.json({ data: { status: 'ok' } })
  })

  app.use('/api/links', createLinksRouter({ env, linkService, ownerService }))
  app.use(
    '/api/metadata',
    createMetadataRouter({
      metadataService,
      protectMutation: requireTrustedMutationOrigin(env),
    }),
  )
  app.use(
    createPublicLinksRouter({
      linkService,
      renderClient: serveClient
        ? (response, status = 200) =>
            response.status(status).sendFile(path.join(clientDist, 'index.html'))
        : null,
    }),
  )

  app.use('/api', (_request, response) => {
    response.status(404).json({
      error: {
        code: 'API_NOT_FOUND',
        message: '找不到此 API。',
      },
    })
  })

  if (serveClient) {
    app.use(express.static(clientDist))
    app.get(/.*/, (_request, response) => {
      response.sendFile(path.join(clientDist, 'index.html'))
    })
  }

  app.use((error, _request, response, _next) => {
    const status = error.status || 500
    const body = {
      code: error.code || 'INTERNAL_ERROR',
      message: status === 500 ? '伺服器發生錯誤。' : error.message,
    }
    if (error.fields) body.fields = error.fields

    response.status(status).json({ error: body })
  })

  return app
}

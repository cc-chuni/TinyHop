import express from 'express'
import request from 'supertest'
import { describe, expect, it, vi } from 'vitest'
import { createPublicLinksRouter } from '../src/routes/public-links.js'
import { HttpError } from '../src/utils/http-error.js'

function createTestApp(trustProxyHops) {
  const app = express()
  app.set('trust proxy', trustProxyHops)
  app.use(express.json())
  app.use(
    createPublicLinksRouter({
      linkService: {
        unlock: vi.fn().mockRejectedValue(
          new HttpError(401, 'INVALID_LINK_PASSWORD', '密碼不正確。'),
        ),
      },
      renderClient: null,
    }),
  )
  app.use((error, _request, response, _next) => {
    response.status(error.status || 500).json({
      error: { code: error.code || 'INTERNAL_ERROR', message: error.message },
    })
  })
  return app
}

async function attempt(app, clientIp) {
  return request(app)
    .post('/api/public/links/example/unlock')
    .set('X-Forwarded-For', clientIp)
    .send({ password: 'Wrong!12' })
}

describe('rate limiting behind a trusted reverse proxy', () => {
  it('keeps different forwarded visitor IPs in separate buckets', async () => {
    const app = createTestApp(1)

    for (let attemptNumber = 0; attemptNumber < 5; attemptNumber += 1) {
      expect((await attempt(app, '203.0.113.10')).status).toBe(401)
    }

    expect((await attempt(app, '203.0.113.10')).status).toBe(429)
    expect((await attempt(app, '203.0.113.11')).status).toBe(401)
  })

  it('does not trust a forwarded visitor IP when proxy hops are disabled', async () => {
    const app = createTestApp(0)

    for (let attemptNumber = 0; attemptNumber < 5; attemptNumber += 1) {
      expect((await attempt(app, `203.0.113.${attemptNumber + 10}`)).status).toBe(401)
    }

    expect((await attempt(app, '203.0.113.99')).status).toBe(429)
  })
})

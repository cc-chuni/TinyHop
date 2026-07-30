import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMetadataRouter } from '../src/routes/metadata.js'

function createTestApp(metadataService) {
  const app = express()
  app.use(express.json())
  app.use(
    '/api/metadata',
    createMetadataRouter({
      metadataService,
      protectMutation: (_request, _response, next) => next(),
    }),
  )
  app.use((error, _request, response, _next) => {
    response.status(error.status || 500).json({
      error: { code: error.code || 'INTERNAL_ERROR', message: error.message },
    })
  })
  return app
}

describe('metadata API', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns only the temporary title and description', async () => {
    const metadataService = {
      retrieve: vi.fn().mockResolvedValue({ title: 'Example', description: 'Description' }),
    }

    const response = await request(createTestApp(metadataService))
      .post('/api/metadata')
      .send({ originalUrl: 'https://example.com' })

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      data: { title: 'Example', description: 'Description' },
    })
  })

  it('limits repeated retrieval attempts', async () => {
    const metadataService = {
      retrieve: vi.fn().mockResolvedValue({ title: '', description: '' }),
    }
    const app = createTestApp(metadataService)

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/api/metadata')
        .send({ originalUrl: 'https://example.com' })
      expect(response.status).toBe(200)
    }

    const limited = await request(app)
      .post('/api/metadata')
      .send({ originalUrl: 'https://example.com' })

    expect(limited.status).toBe(429)
    expect(limited.body.error.code).toBe('RATE_LIMITED')
    expect(metadataService.retrieve).toHaveBeenCalledTimes(10)
  })
})

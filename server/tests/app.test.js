import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { access } from 'node:fs/promises'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

describe('same-origin application shell', () => {
  it('returns a uniform health response', async () => {
    const response = await request(createApp({ serveClient: false })).get('/api/health')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ data: { status: 'ok' } })
  })

  it('keeps unknown API requests out of the Vue fallback', async () => {
    const response = await request(createApp({ serveClient: false })).get('/api/missing')

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('API_NOT_FOUND')
  })

  it.each(['/', '/links', '/links/new'])('serves Vue for %s', async (route) => {
    await access(path.join(projectRoot, 'client/dist/index.html'))
    const response = await request(createApp()).get(route)

    expect(response.status).toBe(200)
    expect(response.type).toContain('html')
    expect(response.text).toContain('<div id="app">')
    expect(response.text).toContain('id="initial-loader"')
  })
})

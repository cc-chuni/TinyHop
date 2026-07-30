import request from 'supertest'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { PrismaClient } from '@prisma/client'
import { createApp } from '../src/app.js'

const prisma = new PrismaClient()
const aliases = new Set()

function uniqueAlias(label) {
  const value = `mutate-${label}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  aliases.add(value)
  return value
}

function cookie(response) {
  return response.headers['set-cookie']?.[0].split(';')[0]
}

async function create(app, label) {
  const response = await request(app)
    .post('/api/links')
    .send({ originalUrl: 'https://example.com', alias: uniqueAlias(label) })
  return { cookie: cookie(response), link: response.body.data }
}

async function cleanup() {
  if (!aliases.size) return
  const links = await prisma.shortLink.findMany({
    where: { alias: { in: [...aliases] } },
    select: { ownerId: true },
  })
  const ownerIds = [...new Set(links.map(({ ownerId }) => ownerId))]
  await prisma.shortLink.deleteMany({ where: { alias: { in: [...aliases] } } })
  if (ownerIds.length) await prisma.anonymousOwner.deleteMany({ where: { id: { in: ownerIds } } })
  aliases.clear()
}

describe('owner link mutations', () => {
  beforeAll(() => prisma.$connect())
  afterEach(cleanup)
  afterAll(async () => {
    await cleanup()
    await prisma.$disconnect()
  })

  it('retires a link, hides it from the list, and keeps its alias reserved', async () => {
    const app = createApp({ serveClient: false, prisma })
    const owned = await create(app, 'retire')

    const deleted = await request(app)
      .delete(`/api/links/${owned.link.id}`)
      .set('Cookie', owned.cookie)
      .send({})
    const list = await request(app).get('/api/links').set('Cookie', owned.cookie)
    const reused = await request(app)
      .post('/api/links')
      .send({ originalUrl: 'https://example.org', alias: owned.link.alias })
    const stored = await prisma.shortLink.findUnique({ where: { id: owned.link.id } })

    expect(deleted.status).toBe(200)
    expect(deleted.body).toEqual({ data: { id: owned.link.id, retired: true } })
    expect(list.body.data.totalItems).toBe(0)
    expect(stored.deletedAt).toBeInstanceOf(Date)
    expect(stored.isActive).toBe(false)
    expect(reused.status).toBe(409)
    expect(reused.body.error.code).toBe('ALIAS_UNAVAILABLE')
  }, 20_000)

  it('returns the same not-found envelope for repeated and cross-owner deletion', async () => {
    const app = createApp({ serveClient: false, prisma })
    const first = await create(app, 'first')
    const second = await create(app, 'second')
    await request(app).delete(`/api/links/${first.link.id}`).set('Cookie', first.cookie).send({})

    const repeated = await request(app)
      .delete(`/api/links/${first.link.id}`)
      .set('Cookie', first.cookie)
      .send({})
    const crossOwner = await request(app)
      .delete(`/api/links/${second.link.id}`)
      .set('Cookie', first.cookie)
      .send({})

    expect(repeated.status).toBe(404)
    expect(repeated.body.error).toMatchObject({ code: 'LINK_NOT_FOUND', message: expect.any(String) })
    expect(crossOwner.status).toBe(404)
    expect(crossOwner.body.error.code).toBe('LINK_NOT_FOUND')
  }, 20_000)

  it('returns field details in the uniform validation envelope', async () => {
    const response = await request(createApp({ serveClient: false, prisma }))
      .post('/api/links')
      .send({ originalUrl: 'not-a-url' })

    expect(response.status).toBe(400)
    expect(response.body).toMatchObject({
      error: {
        code: 'VALIDATION_ERROR',
        message: expect.any(String),
        fields: { originalUrl: expect.any(String) },
      },
    })
  })
})

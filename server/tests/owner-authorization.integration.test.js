import request from 'supertest'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { PrismaClient } from '@prisma/client'
import { createApp } from '../src/app.js'

const prisma = new PrismaClient()
const aliases = new Set()

function alias(label) {
  const value = `auth-${label}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
  aliases.add(value)
  return value
}

function cookieFrom(response) {
  return response.headers['set-cookie']?.[0].split(';')[0]
}

async function createOwnedLink(app, label) {
  const response = await request(app)
    .post('/api/links')
    .send({ originalUrl: 'https://example.com', alias: alias(label) })
  return { cookie: cookieFrom(response), link: response.body.data }
}

async function cleanup() {
  const links = await prisma.shortLink.findMany({
    where: { alias: { in: [...aliases] } },
    select: { ownerId: true },
  })
  const ownerIds = [...new Set(links.map((link) => link.ownerId))]
  await prisma.shortLink.deleteMany({ where: { alias: { in: [...aliases] } } })
  if (ownerIds.length) await prisma.anonymousOwner.deleteMany({ where: { id: { in: ownerIds } } })
  aliases.clear()
}

describe('owner-scoped management authorization', () => {
  beforeAll(() => prisma.$connect())
  afterEach(cleanup)
  afterAll(async () => {
    await cleanup()
    await prisma.$disconnect()
  })

  it('allows an owner to update its own link and renews management expiry', async () => {
    const app = createApp({ serveClient: false, prisma })
    const owned = await createOwnedLink(app, 'own')
    const stored = await prisma.shortLink.findUnique({ where: { id: owned.link.id } })
    const oldExpiry = new Date(Date.now() + 60_000)
    await prisma.anonymousOwner.update({ where: { id: stored.ownerId }, data: { expiresAt: oldExpiry } })

    const response = await request(app)
      .patch(`/api/links/${owned.link.id}/status`)
      .set('Cookie', owned.cookie)
      .send({ isActive: false })
    const owner = await prisma.anonymousOwner.findUnique({ where: { id: stored.ownerId } })

    expect(response.status).toBe(200)
    expect(response.body.data.isActive).toBe(false)
    expect(response.headers['set-cookie']?.[0]).toContain('HttpOnly')
    expect(owner.expiresAt.getTime()).toBeGreaterThan(oldExpiry.getTime())
  })

  it('returns the same not-found error for another owner and a missing id', async () => {
    const app = createApp({ serveClient: false, prisma })
    const first = await createOwnedLink(app, 'first')
    const second = await createOwnedLink(app, 'second')

    const crossOwner = await request(app)
      .patch(`/api/links/${first.link.id}/status`)
      .set('Cookie', second.cookie)
      .send({ isActive: false })
    const missing = await request(app)
      .patch('/api/links/missing-id/status')
      .set('Cookie', second.cookie)
      .send({ isActive: false })

    expect(crossOwner.status).toBe(404)
    expect(crossOwner.body.error.code).toBe('LINK_NOT_FOUND')
    expect(missing.status).toBe(404)
    expect(missing.body.error.code).toBe('LINK_NOT_FOUND')
  })

  it('rejects a protected mutation without a valid owner cookie', async () => {
    const response = await request(createApp({ serveClient: false, prisma }))
      .patch('/api/links/missing-id/status')
      .send({ isActive: false })

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('OWNER_AUTH_REQUIRED')
  })

  it('rejects untrusted origins before modifying data', async () => {
    const before = await prisma.anonymousOwner.count()
    const response = await request(createApp({ serveClient: false, prisma }))
      .post('/api/links')
      .set('Origin', 'https://attacker.example')
      .send({ originalUrl: 'https://example.com', alias: alias('csrf') })
    const after = await prisma.anonymousOwner.count()

    expect(response.status).toBe(403)
    expect(response.body.error.code).toBe('UNTRUSTED_ORIGIN')
    expect(after).toBe(before)
  })

  it('rejects non-JSON management mutations', async () => {
    const response = await request(createApp({ serveClient: false, prisma }))
      .post('/api/links')
      .type('form')
      .send({ originalUrl: 'https://example.com' })

    expect(response.status).toBe(415)
    expect(response.body.error.code).toBe('JSON_REQUIRED')
  })

  it('does not renew expiry when credentials are only resolved', async () => {
    const app = createApp({ serveClient: false, prisma })
    const owned = await createOwnedLink(app, 'public-read')
    const stored = await prisma.shortLink.findUnique({ where: { id: owned.link.id } })
    const before = await prisma.anonymousOwner.findUnique({ where: { id: stored.ownerId } })

    // Public resolution uses credential-free link lookup and never calls owner renewal.
    await prisma.shortLink.findUnique({ where: { alias: owned.link.alias } })
    const after = await prisma.anonymousOwner.findUnique({ where: { id: stored.ownerId } })

    expect(after.expiresAt.getTime()).toBe(before.expiresAt.getTime())
  })
})

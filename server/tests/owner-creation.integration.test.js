import request from 'supertest'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { PrismaClient } from '@prisma/client'
import { createApp } from '../src/app.js'
import { loadEnv } from '../src/config/env.js'

const prisma = new PrismaClient()
const testAliases = new Set()

function uniqueAlias(label) {
  const alias = `test-${label}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
  testAliases.add(alias)
  return alias
}

async function cleanup() {
  if (testAliases.size === 0) return
  const links = await prisma.shortLink.findMany({
    where: { alias: { in: [...testAliases] } },
    select: { ownerId: true },
  })
  const ownerIds = [...new Set(links.map((link) => link.ownerId))]

  await prisma.shortLink.deleteMany({ where: { alias: { in: [...testAliases] } } })
  if (ownerIds.length > 0) {
    await prisma.anonymousOwner.deleteMany({ where: { id: { in: ownerIds } } })
  }
  testAliases.clear()
}

describe('anonymous first-link transaction', () => {
  beforeAll(async () => {
    await prisma.$connect()
  })

  afterEach(cleanup)

  afterAll(async () => {
    await cleanup()
    await prisma.$disconnect()
  })

  it('does not create an owner when an anonymous browser opens an empty list', async () => {
    const before = await prisma.anonymousOwner.count()
    const response = await request(createApp({ serveClient: false, prisma })).get('/api/links')
    const after = await prisma.anonymousOwner.count()

    expect(response.status).toBe(200)
    expect(response.body.data.items).toEqual([])
    expect(response.headers['set-cookie']).toBeUndefined()
    expect(after).toBe(before)
  })

  it('creates the owner and first link atomically and sets a protected cookie', async () => {
    const alias = uniqueAlias('first')
    const response = await request(createApp({ serveClient: false, prisma })).post('/api/links').send({
      originalUrl: 'https://example.com/path?utm_source=test',
      alias,
      isActive: true,
    })

    expect(response.status).toBe(201)
    expect(response.body.data).toMatchObject({ alias, isActive: true })
    expect(response.body.data).not.toHaveProperty('passwordHash')
    expect(response.body.data).not.toHaveProperty('ownerId')

    const cookie = response.headers['set-cookie']?.[0]
    expect(cookie).toContain('tinyhop_owner=')
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Lax')
    expect(cookie).not.toContain('Secure')

    const stored = await prisma.shortLink.findUnique({
      where: { alias },
      include: { owner: true },
    })
    expect(stored?.owner.tokenHash).toMatch(/^[a-f0-9]{64}$/)
    expect(cookie).not.toContain(stored.owner.tokenHash)
  })

  it('rolls back a new owner when its custom alias conflicts', async () => {
    const alias = uniqueAlias('conflict')
    const app = createApp({ serveClient: false, prisma })
    await request(app).post('/api/links').send({ originalUrl: 'https://example.com', alias })
    const before = await prisma.anonymousOwner.count()

    const response = await request(app)
      .post('/api/links')
      .send({ originalUrl: 'https://example.org', alias })
    const after = await prisma.anonymousOwner.count()

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('ALIAS_UNAVAILABLE')
    expect(after).toBe(before)
  })

  it('adds Secure to the owner cookie in production', async () => {
    const alias = uniqueAlias('secure')
    const env = loadEnv({ NODE_ENV: 'production', OWNER_COOKIE_NAME: 'tinyhop_owner' })
    const response = await request(createApp({ serveClient: false, prisma, env }))
      .post('/api/links')
      .send({ originalUrl: 'https://example.com', alias })

    expect(response.headers['set-cookie']?.[0]).toContain('Secure')
  })
})

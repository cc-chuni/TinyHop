import request from 'supertest'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { PrismaClient } from '@prisma/client'
import { createApp } from '../src/app.js'

const prisma = new PrismaClient()
const prefixes = new Set()

function prefix(label) {
  const value = `list-${label}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  prefixes.add(value)
  return value
}

function cookie(response) {
  return response.headers['set-cookie']?.[0].split(';')[0]
}

async function cleanup() {
  if (!prefixes.size) return
  const links = await prisma.shortLink.findMany({
    where: { OR: [...prefixes].map((value) => ({ alias: { startsWith: value } })) },
    select: { ownerId: true },
  })
  const ownerIds = [...new Set(links.map(({ ownerId }) => ownerId))]
  await prisma.shortLink.deleteMany({ where: { ownerId: { in: ownerIds } } })
  if (ownerIds.length) await prisma.anonymousOwner.deleteMany({ where: { id: { in: ownerIds } } })
  prefixes.clear()
}

async function seedOwner(app, label, count) {
  const base = prefix(label)
  const first = await request(app).post('/api/links').send({
    originalUrl: `https://example.com/${label}/0`,
    alias: `${base}-0`,
    note: `campaign ${label}`,
    isActive: true,
  })
  const ownerCookie = cookie(first)
  for (let index = 1; index < count; index += 1) {
    await request(app)
      .post('/api/links')
      .set('Cookie', ownerCookie)
      .send({
        originalUrl: `https://example.com/${label}/${index}`,
        alias: `${base}-${index}`,
        note: index === 2 ? 'special newsletter' : `campaign ${label}`,
        isActive: index % 2 === 0,
      })
  }
  return { base, cookie: ownerCookie }
}

describe('owner-scoped link list', () => {
  beforeAll(() => prisma.$connect())
  afterEach(cleanup)
  afterAll(async () => {
    await cleanup()
    await prisma.$disconnect()
  })

  it('isolates owners and returns page metadata without hashes', async () => {
    const app = createApp({ serveClient: false, prisma })
    const first = await seedOwner(app, 'first', 5)
    await seedOwner(app, 'second', 3)

    const response = await request(app)
      .get('/api/links?page=2&pageSize=2')
      .set('Cookie', first.cookie)

    expect(response.status).toBe(200)
    expect(response.body.data).toMatchObject({ page: 2, pageSize: 2, totalItems: 5, totalPages: 3 })
    expect(response.body.data.items).toHaveLength(2)
    expect(response.body.data.items.every((link) => link.alias.startsWith(first.base))).toBe(true)
    expect(response.body.data.items.every((link) => link.clickCount === 0)).toBe(true)
    expect(JSON.stringify(response.body)).not.toContain('passwordHash')
    expect(JSON.stringify(response.body)).not.toContain('tokenHash')
  }, 20_000)

  it('searches alias, destination, and note and filters status', async () => {
    const app = createApp({ serveClient: false, prisma })
    const owner = await seedOwner(app, 'search', 4)

    const byNote = await request(app)
      .get('/api/links?search=newsletter&status=active')
      .set('Cookie', owner.cookie)
    const byDestination = await request(app)
      .get('/api/links?search=/search/1&status=inactive')
      .set('Cookie', owner.cookie)
    const byAlias = await request(app)
      .get(`/api/links?search=${owner.base}-0`)
      .set('Cookie', owner.cookie)

    expect(byNote.body.data.items).toHaveLength(1)
    expect(byNote.body.data.items[0].note).toBe('special newsletter')
    expect(byDestination.body.data.items).toHaveLength(1)
    expect(byDestination.body.data.items[0].isActive).toBe(false)
    expect(byAlias.body.data.items).toHaveLength(1)
  })

  it('rejects page sizes above 100', async () => {
    const response = await request(createApp({ serveClient: false, prisma })).get(
      '/api/links?pageSize=101',
    )

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
  })
})

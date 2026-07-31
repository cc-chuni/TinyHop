import bcrypt from 'bcryptjs'
import request from 'supertest'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { PrismaClient } from '@prisma/client'
import { createApp } from '../src/app.js'

const prisma = new PrismaClient()
const aliases = new Set()

function customAlias(label) {
  const value = `create-${label}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
  aliases.add(value)
  return value
}

async function cleanup() {
  const links = await prisma.shortLink.findMany({
    where: { alias: { in: [...aliases] } },
    select: { ownerId: true },
  })
  const ownerIds = [...new Set(links.map(({ ownerId }) => ownerId))]
  await prisma.shortLink.deleteMany({ where: { alias: { in: [...aliases] } } })
  if (ownerIds.length) await prisma.anonymousOwner.deleteMany({ where: { id: { in: ownerIds } } })
  aliases.clear()
}

describe('short-link creation persistence', () => {
  beforeAll(() => prisma.$connect())
  afterEach(cleanup)
  afterAll(async () => {
    await cleanup()
    await prisma.$disconnect()
  })

  it('preserves UTM, stores final note, and hashes the password', async () => {
    const alias = customAlias('protected')
    const originalUrl =
      'https://example.com/sale?utm_source=newsletter&utm_medium=email&utm_campaign=summer'
    const response = await request(createApp({ serveClient: false, prisma })).post('/api/links').send({
      originalUrl,
      alias,
      note: '夏季活動頁',
      password: 'Safe!123',
      isActive: true,
    })
    const stored = await prisma.shortLink.findUnique({ where: { alias } })

    expect(response.status).toBe(201)
    expect(response.body.data).toMatchObject({
      alias,
      originalUrl,
      note: '夏季活動頁',
      isPasswordProtected: true,
      clickCount: 0,
    })
    expect(response.body.data).not.toHaveProperty('passwordHash')
    expect(stored.originalUrl).toBe(originalUrl)
    expect(stored.note).toBe('夏季活動頁')
    expect(stored.passwordHash).not.toBe('Safe!123')
    expect(await bcrypt.compare('Safe!123', stored.passwordHash)).toBe(true)
  })

  it('generates a seven-character lowercase alphanumeric alias', async () => {
    const response = await request(createApp({ serveClient: false, prisma }))
      .post('/api/links')
      .send({ originalUrl: 'https://example.com' })
    aliases.add(response.body.data.alias)

    expect(response.status).toBe(201)
    expect(response.body.data.alias).toMatch(/^[a-z0-9]{7}$/)
  })

  it('rate limits repeated creation attempts with a stable envelope', async () => {
    const app = createApp({ serveClient: false, prisma })
    const responses = []
    for (let attempt = 0; attempt < 21; attempt += 1) {
      responses.push(
        await request(app)
          .post('/api/links')
          .send({ originalUrl: `https://example.com/rate-limit-${attempt}` }),
      )
    }

    responses.slice(0, 20).forEach((response) => {
      expect(response.status).toBe(201)
      aliases.add(response.body.data.alias)
    })
    expect(responses[20].status).toBe(429)
    expect(responses[20].body.error.code).toBe('RATE_LIMITED')
  }, 30_000)
})

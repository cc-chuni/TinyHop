import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaClient } from '@prisma/client'
import { createApp } from '../src/app.js'

const prisma = new PrismaClient()
const marker = `public-${Date.now().toString(36)}`
let owner

beforeAll(async () => {
  await prisma.$connect()
  owner = await prisma.anonymousOwner.create({
    data: {
      tokenHash: `${marker}-hash`,
      expiresAt: new Date(Date.now() + 86_400_000),
      links: {
        create: [
          {
            alias: `${marker}-active`,
            originalUrl:
              'https://example.com/sale?utm_source=newsletter&utm_medium=email&utm_campaign=summer',
          },
          { alias: `${marker}-inactive`, originalUrl: 'https://example.com', isActive: false },
          {
            alias: `${marker}-deleted`,
            originalUrl: 'https://example.com',
            deletedAt: new Date(),
            isActive: false,
          },
        ],
      },
    },
  })
})

afterAll(async () => {
  await prisma.shortLink.deleteMany({ where: { ownerId: owner.id } })
  await prisma.anonymousOwner.delete({ where: { id: owner.id } })
  await prisma.$disconnect()
})

describe('public link resolution', () => {
  it('redirects an active unprotected alias with the complete query string', async () => {
    const response = await request(createApp({ serveClient: false, prisma })).get(`/${marker}-active`)

    expect(response.status).toBe(302)
    expect(response.headers.location).toBe(
      'https://example.com/sale?utm_source=newsletter&utm_medium=email&utm_campaign=summer',
    )
  })

  it.each([`${marker}-missing`, `${marker}-inactive`, `${marker}-deleted`])(
    'returns the same unavailable contract for %s',
    async (alias) => {
      const response = await request(createApp({ serveClient: false, prisma })).get(
        `/api/public/links/${alias}`,
      )

      expect(response.status).toBe(404)
      expect(response.body).toEqual({
        error: { code: 'LINK_UNAVAILABLE', message: '此連結目前無法使用。' },
      })
    },
  )

  it('does not change owner expiry during public resolution', async () => {
    const before = await prisma.anonymousOwner.findUnique({ where: { id: owner.id } })
    await request(createApp({ serveClient: false, prisma })).get(`/${marker}-active`)
    const after = await prisma.anonymousOwner.findUnique({ where: { id: owner.id } })

    expect(after.expiresAt.getTime()).toBe(before.expiresAt.getTime())
  })

  it('exposes no management or secret fields from the public resolver', async () => {
    const response = await request(createApp({ serveClient: false, prisma })).get(
      `/api/public/links/${marker}-active`,
    )
    const serialized = JSON.stringify(response.body)

    expect(response.body).toEqual({ data: { alias: `${marker}-active`, requiresPassword: false } })
    expect(serialized).not.toContain('owner')
    expect(serialized).not.toContain('Hash')
    expect(serialized).not.toContain('originalUrl')
  })

  it('increments click count exactly once per successful redirect', async () => {
    const alias = `${marker}-clickcount`
    await prisma.shortLink.create({
      data: { ownerId: owner.id, alias, originalUrl: 'https://example.com/clickcount' },
    })

    await request(createApp({ serveClient: false, prisma })).get(`/${alias}`)

    const link = await prisma.shortLink.findUnique({ where: { alias } })
    expect(link.clickCount).toBe(1)
  })

  it('does not change click count when only checking password requirement', async () => {
    const before = await prisma.shortLink.findUnique({ where: { alias: `${marker}-active` } })

    await request(createApp({ serveClient: false, prisma })).get(
      `/api/public/links/${marker}-active`,
    )

    const after = await prisma.shortLink.findUnique({ where: { alias: `${marker}-active` } })
    expect(after.clickCount).toBe(before.clickCount)
  })

  it('increments click count atomically under concurrent redirects', async () => {
    const alias = `${marker}-concurrent`
    await prisma.shortLink.create({
      data: { ownerId: owner.id, alias, originalUrl: 'https://example.com/concurrent' },
    })
    const app = createApp({ serveClient: false, prisma })

    await Promise.all(Array.from({ length: 5 }, () => request(app).get(`/${alias}`)))

    const link = await prisma.shortLink.findUnique({ where: { alias } })
    expect(link.clickCount).toBe(5)
  })
})

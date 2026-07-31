import bcrypt from 'bcryptjs'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaClient } from '@prisma/client'
import { createApp } from '../src/app.js'

const prisma = new PrismaClient()
const alias = `locked-${Date.now().toString(36)}`
const destinationUrl = 'https://example.com/private?utm_campaign=launch'
let owner

beforeAll(async () => {
  await prisma.$connect()
  owner = await prisma.anonymousOwner.create({
    data: {
      tokenHash: `${alias}-hash`,
      expiresAt: new Date(Date.now() + 86_400_000),
      links: {
        create: {
          alias,
          originalUrl: destinationUrl,
          passwordHash: await bcrypt.hash('Open!123', 12),
        },
      },
    },
  })
})

afterAll(async () => {
  await prisma.shortLink.deleteMany({ where: { ownerId: owner.id } })
  await prisma.anonymousOwner.delete({ where: { id: owner.id } })
  await prisma.$disconnect()
})

describe('password-protected public link', () => {
  it('serves the Vue shell at the original alias URL', async () => {
    const response = await request(createApp({ prisma })).get(`/${alias}`)

    expect(response.status).toBe(200)
    expect(response.type).toContain('html')
    expect(response.text).toContain('<div id="app">')
    expect(response.text).toContain('id="initial-loader"')
  })

  it('returns only the destination for the correct password', async () => {
    const response = await request(createApp({ serveClient: false, prisma }))
      .post(`/api/public/links/${alias}/unlock`)
      .send({ password: 'Open!123' })

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ data: { destinationUrl } })
    expect(JSON.stringify(response.body)).not.toContain('passwordHash')
    expect(JSON.stringify(response.body)).not.toContain('owner')
  })

  it('rejects a wrong password without revealing the destination', async () => {
    const response = await request(createApp({ serveClient: false, prisma }))
      .post(`/api/public/links/${alias}/unlock`)
      .send({ password: 'Wrong!12' })

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('INVALID_LINK_PASSWORD')
    expect(JSON.stringify(response.body)).not.toContain(destinationUrl)
  })

  it('increments click count on successful unlock', async () => {
    const before = await prisma.shortLink.findUnique({ where: { alias } })

    await request(createApp({ serveClient: false, prisma }))
      .post(`/api/public/links/${alias}/unlock`)
      .send({ password: 'Open!123' })

    const after = await prisma.shortLink.findUnique({ where: { alias } })
    expect(after.clickCount).toBe(before.clickCount + 1)
  })

  it('does not change click count on wrong password', async () => {
    const before = await prisma.shortLink.findUnique({ where: { alias } })

    await request(createApp({ serveClient: false, prisma }))
      .post(`/api/public/links/${alias}/unlock`)
      .send({ password: 'Wrong!12' })

    const after = await prisma.shortLink.findUnique({ where: { alias } })
    expect(after.clickCount).toBe(before.clickCount)
  })

  it('rate limits repeated attempts with a stable envelope', async () => {
    const app = createApp({ serveClient: false, prisma })
    const responses = []
    for (let attempt = 0; attempt < 6; attempt += 1) {
      responses.push(
        await request(app)
          .post(`/api/public/links/${alias}/unlock`)
          .send({ password: 'Wrong!12' }),
      )
    }

    expect(responses[5].status).toBe(429)
    expect(responses[5].body.error.code).toBe('RATE_LIMITED')
  }, 20_000)
})

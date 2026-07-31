import bcrypt from 'bcryptjs'
import { Prisma } from '@prisma/client'
import { generateAlias } from '../utils/alias.js'
import { HttpError } from '../utils/http-error.js'

const MAX_ALIAS_ATTEMPTS = 5

function toSafeLink(link) {
  return {
    id: link.id,
    alias: link.alias,
    originalUrl: link.originalUrl,
    note: link.note,
    isActive: link.isActive,
    isPasswordProtected: Boolean(link.passwordHash),
    clickCount: link.clickCount,
    createdAt: link.createdAt,
    updatedAt: link.updatedAt,
  }
}

function isUniqueConflict(error) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'
}

export function createLinkService({ prisma, ownerService, generateAliasFn = generateAlias }) {
  async function create(request, response, input) {
    const ownerCredential = await ownerService.findFromRequest(request)
    const passwordHash = input.password ? await bcrypt.hash(input.password, 12) : null
    const attempts = input.alias ? 1 : MAX_ALIAS_ATTEMPTS

    for (let attempt = 0; attempt < attempts; attempt += 1) {
      const alias = input.alias || generateAliasFn()

      try {
        let link
        if (ownerCredential) {
          link = await prisma.shortLink.create({
            data: {
              alias,
              originalUrl: input.originalUrl,
              note: input.note,
              passwordHash,
              isActive: input.isActive,
              ownerId: ownerCredential.owner.id,
            },
          })
          await ownerService.renew(ownerCredential, response)
        } else {
          const credential = ownerService.createCredential()
          const owner = await prisma.$transaction(async (transaction) =>
            transaction.anonymousOwner.create({
              data: {
                tokenHash: credential.tokenHash,
                expiresAt: credential.expiresAt,
                links: {
                  create: {
                    alias,
                    originalUrl: input.originalUrl,
                    note: input.note,
                    passwordHash,
                    isActive: input.isActive,
                  },
                },
              },
              include: { links: true },
            }),
          )
          link = owner.links[0]
          ownerService.setCookie(response, credential)
        }

        return toSafeLink(link)
      } catch (error) {
        if (!isUniqueConflict(error)) throw error
        if (input.alias) {
          throw new HttpError(409, 'ALIAS_UNAVAILABLE', '此短網址代碼已被使用，請更換其他代碼。')
        }
      }
    }

    throw new HttpError(503, 'ALIAS_GENERATION_FAILED', '暫時無法產生短網址代碼，請重試。')
  }

  async function updateStatus(ownerCredential, id, isActive) {
    await ownerService.findOwnedLink(ownerCredential.owner.id, id)
    return prisma.shortLink.update({
      where: { id },
      data: { isActive },
    })
  }

  async function list(ownerId, query) {
    const where = {
      ownerId,
      deletedAt: null,
    }
    if (query.status !== 'all') where.isActive = query.status === 'active'
    if (query.search) {
      where.OR = [
        { alias: { contains: query.search, mode: 'insensitive' } },
        { originalUrl: { contains: query.search, mode: 'insensitive' } },
        { note: { contains: query.search, mode: 'insensitive' } },
      ]
    }

    const [links, totalItems] = await prisma.$transaction([
      prisma.shortLink.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.shortLink.count({ where }),
    ])

    return {
      items: links.map(toSafeLink),
      page: query.page,
      pageSize: query.pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / query.pageSize),
    }
  }

  async function retire(ownerCredential, id) {
    await ownerService.findOwnedLink(ownerCredential.owner.id, id)
    return prisma.shortLink.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    })
  }

  async function resolvePublic(alias) {
    const link = await prisma.shortLink.findFirst({
      where: { alias, isActive: true, deletedAt: null },
      select: { alias: true, originalUrl: true, passwordHash: true },
    })
    if (!link) throw new HttpError(404, 'LINK_UNAVAILABLE', '此連結目前無法使用。')
    return link
  }

  async function unlock(alias, password) {
    const link = await resolvePublic(alias)
    if (!link.passwordHash || !(await bcrypt.compare(password, link.passwordHash))) {
      throw new HttpError(401, 'INVALID_LINK_PASSWORD', '密碼不正確。')
    }
    await incrementClickCount(alias)
    return link.originalUrl
  }

  async function incrementClickCount(alias) {
    try {
      await prisma.shortLink.update({ where: { alias }, data: { clickCount: { increment: 1 } } })
    } catch {
      // Best-effort counter: a failed increment must not block a successful redirect or unlock.
    }
  }

  return { create, incrementClickCount, list, resolvePublic, retire, toSafeLink, unlock, updateStatus }
}

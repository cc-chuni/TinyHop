import { Prisma } from '@prisma/client'
import { describe, expect, it, vi } from 'vitest'
import { createLinkService } from '../src/services/link-service.js'

function uniqueConflict() {
  return new Prisma.PrismaClientKnownRequestError('alias collision', {
    code: 'P2002',
    clientVersion: '5.22.0',
    meta: { target: ['alias'] },
  })
}

describe('generated alias collision policy', () => {
  it('tries five generated aliases then returns a stable failure', async () => {
    const prisma = {
      $transaction: vi.fn().mockRejectedValue(uniqueConflict()),
    }
    const ownerService = {
      findFromRequest: vi.fn().mockResolvedValue(null),
      createCredential: vi.fn().mockReturnValue({
        token: 'token',
        tokenHash: 'hash',
        expiresAt: new Date(),
      }),
      setCookie: vi.fn(),
    }
    const generateAliasFn = vi
      .fn()
      .mockReturnValueOnce('aaaaaaa')
      .mockReturnValueOnce('bbbbbbb')
      .mockReturnValueOnce('ccccccc')
      .mockReturnValueOnce('ddddddd')
      .mockReturnValueOnce('eeeeeee')
    const service = createLinkService({ prisma, ownerService, generateAliasFn })

    await expect(
      service.create({}, {}, { originalUrl: 'https://example.com', isActive: true }),
    ).rejects.toMatchObject({ status: 503, code: 'ALIAS_GENERATION_FAILED' })
    expect(generateAliasFn).toHaveBeenCalledTimes(5)
    expect(prisma.$transaction).toHaveBeenCalledTimes(5)
    expect(ownerService.setCookie).not.toHaveBeenCalled()
  })
})

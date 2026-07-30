import { PrismaClient } from '@prisma/client'

const globalPrisma = globalThis

export const prisma = globalPrisma.__tinyhopPrisma || new PrismaClient()

if (process.env.NODE_ENV !== 'production') {
  globalPrisma.__tinyhopPrisma = prisma
}

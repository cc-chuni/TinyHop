import { z } from 'zod'

export const RESERVED_ALIASES = Object.freeze([
  'api',
  'links',
  'unlock',
  'redirecting',
  'unavailable',
  'admin',
  'login',
])

const reservedAliases = new Set(RESERVED_ALIASES)
const aliasPattern = /^(?!-)(?!.*--)[a-z0-9-]+(?<!-)$/
const visibleAsciiPattern = /^[\x21-\x7e]+$/

function emptyStringToUndefined(value) {
  return typeof value === 'string' && value.trim() === '' ? undefined : value
}

export const aliasSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, '短網址代碼至少需要 3 個字元。')
  .max(40, '短網址代碼最多 40 個字元。')
  .regex(aliasPattern, '只能使用小寫英文字母、數字與單一連字號。')
  .refine((alias) => !reservedAliases.has(alias), '此代碼為系統保留名稱。')

export const destinationUrlSchema = z
  .string()
  .trim()
  .min(1, '請輸入目的網址。')
  .max(4096, '目的網址最多 4096 個字元。')
  .refine((value) => {
    try {
      const url = new URL(value)
      return url.protocol === 'http:' || url.protocol === 'https:'
    } catch {
      return false
    }
  }, '請輸入完整的 HTTP 或 HTTPS 網址。')

export const passwordSchema = z
  .string()
  .min(6, '密碼至少需要 6 個字元。')
  .max(64, '密碼最多 64 個字元。')
  .regex(visibleAsciiPattern, '密碼只能使用不含空白的英文字母、數字與符號。')

export const createLinkSchema = z
  .object({
    originalUrl: destinationUrlSchema,
    alias: z.preprocess(emptyStringToUndefined, aliasSchema.optional()),
    note: z.preprocess(
      emptyStringToUndefined,
      z.string().trim().max(500, '備註最多 500 個字元。').optional(),
    ),
    password: z.preprocess(emptyStringToUndefined, passwordSchema.optional()),
    isActive: z.boolean().default(true),
  })
  .strict()

export const listLinksQuerySchema = z
  .object({
    search: z.preprocess(
      emptyStringToUndefined,
      z.string().trim().max(200, '搜尋文字最多 200 個字元。').optional(),
    ),
    status: z.enum(['all', 'active', 'inactive']).default('all'),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict()

export const linkIdParamsSchema = z.object({ id: z.string().trim().min(1) }).strict()

export const aliasParamsSchema = z.object({ alias: aliasSchema }).strict()

export const updateLinkStatusSchema = z.object({ isActive: z.boolean() }).strict()

export const metadataRequestSchema = z.object({ originalUrl: destinationUrlSchema }).strict()

export const unlockLinkSchema = z.object({ password: passwordSchema }).strict()

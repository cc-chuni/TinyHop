import { describe, expect, it } from 'vitest'
import {
  aliasSchema,
  createLinkSchema,
  destinationUrlSchema,
  listLinksQuerySchema,
  passwordSchema,
  updateLinkStatusSchema,
} from '../src/validators/links.js'

describe('alias validation', () => {
  it.each([
    ['abc', 'abc'],
    ['Summer-25', 'summer-25'],
    ['a'.repeat(40), 'a'.repeat(40)],
  ])('normalizes valid alias %s', (input, expected) => {
    expect(aliasSchema.parse(input)).toBe(expected)
  })

  it.each(['ab', 'a'.repeat(41), '-sale', 'sale-', 'summer--sale', '夏季', 'api']) (
    'rejects invalid or reserved alias %s',
    (input) => {
      expect(aliasSchema.safeParse(input).success).toBe(false)
    },
  )
})

describe('destination URL validation', () => {
  it('preserves a complete UTM URL', () => {
    const url =
      'https://example.com/sale?utm_source=newsletter&utm_medium=email&utm_campaign=summer'

    expect(destinationUrlSchema.parse(url)).toBe(url)
  })

  it.each(['example.com', 'ftp://example.com/file', 'javascript:alert(1)', 'not a url'])(
    'rejects non HTTP(S) destination %s',
    (input) => {
      expect(destinationUrlSchema.safeParse(input).success).toBe(false)
    },
  )

  it('rejects destinations over 4096 characters', () => {
    expect(destinationUrlSchema.safeParse(`https://example.com/${'a'.repeat(4090)}`).success).toBe(
      false,
    )
  })
})

describe('password validation', () => {
  it.each(['abc123', 'A9!xyz', '!@#$%^&*()_+'])('accepts visible ASCII password %s', (password) => {
    expect(passwordSchema.parse(password)).toBe(password)
  })

  it.each(['abc12', 'contains space', '換成中文密碼', `line\nbreak`, 'a'.repeat(65)])(
    'rejects password outside the contract',
    (password) => {
      expect(passwordSchema.safeParse(password).success).toBe(false)
    },
  )
})

describe('link request validation', () => {
  it('treats empty optional fields as omitted and defaults to active', () => {
    const result = createLinkSchema.parse({
      originalUrl: 'https://example.com',
      alias: '',
      note: '',
      password: '',
    })

    expect(result).toEqual({ originalUrl: 'https://example.com', isActive: true })
  })

  it('rejects unknown create fields', () => {
    const result = createLinkSchema.safeParse({
      originalUrl: 'https://example.com',
      ownerId: 'forged-owner',
    })

    expect(result.success).toBe(false)
  })

  it('requires a boolean activation value', () => {
    expect(updateLinkStatusSchema.safeParse({ isActive: 'false' }).success).toBe(false)
  })
})

describe('list query validation', () => {
  it('provides stable pagination defaults', () => {
    expect(listLinksQuerySchema.parse({})).toEqual({ status: 'all', page: 1, pageSize: 20 })
  })

  it('coerces URL query numbers', () => {
    expect(listLinksQuerySchema.parse({ page: '2', pageSize: '100', status: 'active' })).toMatchObject(
      { page: 2, pageSize: 100, status: 'active' },
    )
  })

  it.each([
    { page: '0' },
    { page: '1.5' },
    { pageSize: '0' },
    { pageSize: '101' },
    { status: 'deleted' },
  ])('rejects invalid pagination or status %#', (query) => {
    expect(listLinksQuerySchema.safeParse(query).success).toBe(false)
  })
})

import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const migrationPath = path.join(
  projectRoot,
  'prisma/migrations/20260730115000_init_core_short_links/migration.sql',
)

describe('core short-link migration', () => {
  it('keeps owner credentials and aliases globally unique', async () => {
    const sql = await readFile(migrationPath, 'utf8')

    expect(sql).toContain('CREATE UNIQUE INDEX "AnonymousOwner_tokenHash_key"')
    expect(sql).toContain('CREATE UNIQUE INDEX "ShortLink_alias_key"')
  })

  it('prevents deleting an owner that still owns links', async () => {
    const sql = await readFile(migrationPath, 'utf8')

    expect(sql).toContain('ON DELETE RESTRICT ON UPDATE CASCADE')
  })

  it('includes indexes for expiry and owner-scoped list queries', async () => {
    const sql = await readFile(migrationPath, 'utf8')

    expect(sql).toContain('"AnonymousOwner_expiresAt_idx"')
    expect(sql).toContain('"ShortLink_ownerId_deletedAt_createdAt_idx"')
    expect(sql).toContain('"ShortLink_ownerId_isActive_deletedAt_idx"')
  })
})

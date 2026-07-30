import { describe, expect, it } from 'vitest'
import { loadEnv } from '../src/config/env.js'

describe('environment validation', () => {
  it('uses development defaults', () => {
    expect(loadEnv({})).toMatchObject({ nodeEnv: 'development', port: 3000 })
  })

  it.each(['0', '65536', 'abc', '30.5'])('rejects invalid PORT %s', (port) => {
    expect(() => loadEnv({ PORT: port })).toThrow(/PORT/)
  })

  it('rejects unknown NODE_ENV values', () => {
    expect(() => loadEnv({ NODE_ENV: 'staging' })).toThrow(/NODE_ENV/)
  })
})

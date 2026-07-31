import { describe, expect, it } from 'vitest'
import { loadEnv } from '../src/config/env.js'

describe('environment validation', () => {
  it('uses development defaults', () => {
    expect(loadEnv({})).toMatchObject({
      nodeEnv: 'development',
      port: 3000,
      trustProxyHops: 0,
    })
  })

  it.each(['0', '65536', 'abc', '30.5'])('rejects invalid PORT %s', (port) => {
    expect(() => loadEnv({ PORT: port })).toThrow(/PORT/)
  })

  it('rejects unknown NODE_ENV values', () => {
    expect(() => loadEnv({ NODE_ENV: 'staging' })).toThrow(/NODE_ENV/)
  })

  it('accepts an explicit trusted proxy hop count', () => {
    expect(loadEnv({ TRUST_PROXY_HOPS: '1' }).trustProxyHops).toBe(1)
  })

  it.each(['-1', '1.5', 'abc'])('rejects invalid TRUST_PROXY_HOPS %s', (value) => {
    expect(() => loadEnv({ TRUST_PROXY_HOPS: value })).toThrow(/TRUST_PROXY_HOPS/)
  })
})

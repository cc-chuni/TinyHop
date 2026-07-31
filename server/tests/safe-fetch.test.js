import { describe, expect, it, vi } from 'vitest'
import { createPinnedLookup } from '../src/services/safe-fetch.js'

describe('pinned metadata lookup', () => {
  it('returns only the address supplied by the completed safety check', async () => {
    const lookup = createPinnedLookup([{ address: '93.184.216.34', family: 4 }])
    const callback = vi.fn()

    lookup('example.com', {}, callback)

    expect(callback).toHaveBeenCalledWith(null, '93.184.216.34', 4)
  })

  it('supports callers requesting all pinned addresses', async () => {
    const addresses = [
      { address: '93.184.216.34', family: 4 },
      { address: '2606:2800:220:1:248:1893:25c8:1946', family: 6 },
    ]
    const lookup = createPinnedLookup(addresses)
    const callback = vi.fn()

    lookup('example.com', { all: true }, callback)

    expect(callback).toHaveBeenCalledWith(null, addresses)
  })
})

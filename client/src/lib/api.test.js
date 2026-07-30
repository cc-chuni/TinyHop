import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiRequest } from './api.js'

describe('apiRequest', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('sends an empty JSON document for a DELETE mutation without explicit data', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: { retired: true } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await apiRequest('/api/links/link-1', { method: 'DELETE' })

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/links/link-1',
      expect.objectContaining({
        method: 'DELETE',
        body: '{}',
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      }),
    )
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import worker from './worker.js'

describe('render-wake-proxy worker', () => {
  let fetchMock

  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('forwards the backend response unchanged when the app shell is ready', async () => {
    const backendResponse = new Response('<html><head><title>TinyHop</title></head><body></body></html>', {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    })
    fetchMock.mockResolvedValue(backendResponse)

    const response = await worker.fetch(new Request('https://proxy.example.workers.dev/links'))

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8')
    expect(await response.text()).toContain('<title>TinyHop</title>')
  })

  it('returns its own loading page with 503 when the backend times out', async () => {
    vi.useFakeTimers()
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init.signal.addEventListener('abort', () => {
            reject(Object.assign(new Error('The operation was aborted'), { name: 'AbortError' }))
          })
        }),
    )

    const responsePromise = worker.fetch(new Request('https://proxy.example.workers.dev/'))
    await vi.advanceTimersByTimeAsync(4001)
    const response = await responsePromise

    expect(response.status).toBe(503)
    expect(await response.text()).toContain('tinyhop-wake-proxy')
  })

  it('returns its own loading page with 503 when the backend fetch throws', async () => {
    fetchMock.mockRejectedValue(new Error('network down'))

    const response = await worker.fetch(new Request('https://proxy.example.workers.dev/'))

    expect(response.status).toBe(503)
    expect(await response.text()).toContain('tinyhop-wake-proxy')
  })

  it('replaces a non-application HTML response with its own loading page', async () => {
    const placeholderResponse = new Response('<html><body>Some other page</body></html>', {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    })
    fetchMock.mockResolvedValue(placeholderResponse)

    const response = await worker.fetch(new Request('https://proxy.example.workers.dev/'))

    expect(response.status).toBe(503)
    expect(await response.text()).toContain('tinyhop-wake-proxy')
  })

  it('forwards a 3xx redirect from the backend without following it', async () => {
    const redirectResponse = new Response(null, {
      status: 302,
      headers: { location: 'https://example.com' },
    })
    fetchMock.mockResolvedValue(redirectResponse)

    const response = await worker.fetch(new Request('https://proxy.example.workers.dev/abc123'))

    expect(response.status).toBe(302)
    expect(response.headers.get('location')).toBe('https://example.com')
    expect(fetchMock).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ redirect: 'manual' }))
  })
})

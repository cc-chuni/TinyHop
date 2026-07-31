import { describe, expect, it, vi } from 'vitest'
import { createMetadataService } from '../src/services/metadata-service.js'

const publicLookup = vi.fn().mockResolvedValue([{ address: '93.184.216.34', family: 4 }])

function htmlResponse(html, init = {}) {
  return new Response(html, {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8' },
    ...init,
  })
}

describe('metadata retrieval safety', () => {
  it('extracts static title and description without executing scripts', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      htmlResponse(`
        <html><head>
          <title>TinyHop Target</title>
          <meta name="description" content="A safe description">
          <script>globalThis.executed = true</script>
        </head></html>
      `),
    )
    const service = createMetadataService({ fetchFn, lookupFn: publicLookup })

    await expect(service.retrieve('https://example.com')).resolves.toEqual({
      title: 'TinyHop Target',
      description: 'A safe description',
    })
    expect(globalThis.executed).toBeUndefined()
    expect(fetchFn).toHaveBeenCalledWith(
      new URL('https://example.com/'),
      expect.any(Object),
      [{ address: '93.184.216.34', family: 4 }],
    )
  })

  it('pins the connection to addresses returned by the completed safety lookup', async () => {
    const lookupFn = vi.fn().mockResolvedValueOnce([
      { address: '93.184.216.34', family: 4 },
    ])
    const fetchFn = vi.fn().mockResolvedValue(htmlResponse('<title>Pinned</title>'))
    const service = createMetadataService({ fetchFn, lookupFn })

    await service.retrieve('https://example.com')

    expect(lookupFn).toHaveBeenCalledTimes(1)
    expect(fetchFn.mock.calls[0][2]).toEqual([
      { address: '93.184.216.34', family: 4 },
    ])
  })

  it.each([
    'http://127.0.0.1/admin',
    'http://10.0.0.1/private',
    'http://169.254.169.254/latest/meta-data',
    'http://[::1]/',
  ])('blocks direct local or private destination %s', async (url) => {
    const fetchFn = vi.fn()
    const service = createMetadataService({ fetchFn, lookupFn: publicLookup })

    await expect(service.retrieve(url)).rejects.toMatchObject({ code: 'METADATA_URL_BLOCKED' })
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('allows a direct public IP address', async () => {
    const fetchFn = vi.fn().mockResolvedValue(htmlResponse('<title>Public IP</title>'))
    const lookupFn = vi.fn()
    const service = createMetadataService({ fetchFn, lookupFn })

    await expect(service.retrieve('https://93.184.216.34')).resolves.toEqual({
      title: 'Public IP',
      description: '',
    })
    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect(lookupFn).not.toHaveBeenCalled()
  })

  it('revalidates every redirect and blocks redirect-to-private', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      new Response(null, { status: 302, headers: { location: 'http://127.0.0.1/internal' } }),
    )
    const service = createMetadataService({ fetchFn, lookupFn: publicLookup })

    await expect(service.retrieve('https://example.com')).rejects.toMatchObject({
      code: 'METADATA_URL_BLOCKED',
    })
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })

  it('rejects unsupported content types', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }),
    )
    const service = createMetadataService({ fetchFn, lookupFn: publicLookup })

    await expect(service.retrieve('https://example.com')).rejects.toMatchObject({
      code: 'METADATA_UNSUPPORTED_CONTENT',
    })
  })

  it('stops reading when the response exceeds the configured size', async () => {
    const fetchFn = vi.fn().mockResolvedValue(htmlResponse('x'.repeat(64)))
    const service = createMetadataService({
      fetchFn,
      lookupFn: publicLookup,
      limits: { maxBytes: 16, maxRedirects: 3, timeoutMs: 100 },
    })

    await expect(service.retrieve('https://example.com')).rejects.toMatchObject({
      code: 'METADATA_RESPONSE_TOO_LARGE',
    })
  })

  it('returns a stable timeout error', async () => {
    const fetchFn = vi.fn((_url, { signal }) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
      }),
    )
    const service = createMetadataService({
      fetchFn,
      lookupFn: publicLookup,
      limits: { maxBytes: 16, maxRedirects: 3, timeoutMs: 5 },
    })

    await expect(service.retrieve('https://example.com')).rejects.toMatchObject({
      code: 'METADATA_TIMEOUT',
    })
  })

  it('keeps the timeout active while the response body is being read', async () => {
    const fetchFn = vi.fn((_url, { signal }) =>
      Promise.resolve(
        new Response(
          new ReadableStream({
            start(controller) {
              signal.addEventListener('abort', () =>
                controller.error(new DOMException('Aborted', 'AbortError')),
              )
            },
          }),
          { status: 200, headers: { 'content-type': 'text/html' } },
        ),
      ),
    )
    const service = createMetadataService({
      fetchFn,
      lookupFn: publicLookup,
      limits: { maxBytes: 16, maxRedirects: 3, timeoutMs: 5 },
    })

    await expect(service.retrieve('https://example.com')).rejects.toMatchObject({
      code: 'METADATA_TIMEOUT',
    })
  })

  it('enforces the redirect limit', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      new Response(null, { status: 302, headers: { location: '/again' } }),
    )
    const service = createMetadataService({
      fetchFn,
      lookupFn: publicLookup,
      limits: { maxBytes: 16, maxRedirects: 1, timeoutMs: 100 },
    })

    await expect(service.retrieve('https://example.com')).rejects.toMatchObject({
      code: 'METADATA_TOO_MANY_REDIRECTS',
    })
    expect(fetchFn).toHaveBeenCalledTimes(2)
  })
})

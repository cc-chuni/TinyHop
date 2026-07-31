import dns from 'node:dns/promises'
import ipaddr from 'ipaddr.js'
import { load } from 'cheerio'
import { HttpError } from '../utils/http-error.js'
import { pinnedFetch } from './safe-fetch.js'

const DEFAULT_LIMITS = Object.freeze({
  maxRedirects: 3,
  maxBytes: 512 * 1024,
  timeoutMs: 5_000,
})

function isPublicAddress(address) {
  let parsed
  try {
    parsed = ipaddr.parse(address)
  } catch {
    return false
  }
  if (parsed.kind() === 'ipv6' && parsed.isIPv4MappedAddress()) parsed = parsed.toIPv4Address()
  return parsed.range() === 'unicast'
}

async function assertPublicTarget(url, lookupFn) {
  if (url.username || url.password) {
    throw new HttpError(400, 'METADATA_URL_BLOCKED', '不允許包含登入資訊的網址。')
  }

  const hostname = url.hostname.startsWith('[') && url.hostname.endsWith(']')
    ? url.hostname.slice(1, -1)
    : url.hostname
  const directAddress = ipaddr.isValid(hostname) ? [{ address: hostname }] : null
  const addresses = directAddress || (await lookupFn(hostname, { all: true, verbatim: true }))
  if (!addresses.length || addresses.some(({ address } = {}) => !isPublicAddress(address))) {
    throw new HttpError(400, 'METADATA_URL_BLOCKED', '此網址無法取得頁面資訊。')
  }

  return addresses.map(({ address, family }) => ({
    address,
    family: family || (ipaddr.parse(address).kind() === 'ipv6' ? 6 : 4),
  }))
}

async function readLimitedBody(response, maxBytes) {
  const contentLength = Number(response.headers.get('content-length'))
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new HttpError(413, 'METADATA_RESPONSE_TOO_LARGE', '頁面內容超過可讀取大小。')
  }

  const reader = response.body?.getReader()
  if (!reader) return ''
  const chunks = []
  let total = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > maxBytes) {
      await reader.cancel()
      throw new HttpError(413, 'METADATA_RESPONSE_TOO_LARGE', '頁面內容超過可讀取大小。')
    }
    chunks.push(value)
  }

  const merged = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.byteLength
  }
  return new TextDecoder().decode(merged)
}

export function createMetadataService({
  fetchFn = pinnedFetch,
  lookupFn = dns.lookup,
  limits = DEFAULT_LIMITS,
} = {}) {
  async function retrieve(originalUrl) {
    let currentUrl = new URL(originalUrl)

    for (let redirectCount = 0; redirectCount <= limits.maxRedirects; redirectCount += 1) {
      const validatedAddresses = await assertPublicTarget(currentUrl, lookupFn)
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), limits.timeoutMs)
      let response
      try {
        response = await fetchFn(currentUrl, {
          redirect: 'manual',
          signal: controller.signal,
          headers: { Accept: 'text/html,application/xhtml+xml' },
        }, validatedAddresses)
      } catch (error) {
        if (error.name === 'AbortError' || controller.signal.aborted) {
          throw new HttpError(504, 'METADATA_TIMEOUT', '取得頁面資訊逾時。')
        }
        throw new HttpError(502, 'METADATA_FETCH_FAILED', '無法取得頁面資訊。')
      }

      if (response.status >= 300 && response.status < 400) {
        clearTimeout(timeout)
        const location = response.headers.get('location')
        if (!location || redirectCount === limits.maxRedirects) {
          throw new HttpError(422, 'METADATA_TOO_MANY_REDIRECTS', '頁面轉址次數過多。')
        }
        currentUrl = new URL(location, currentUrl)
        continue
      }

      if (!response.ok) {
        clearTimeout(timeout)
        throw new HttpError(502, 'METADATA_FETCH_FAILED', '目標頁面無法讀取。')
      }
      const contentType = response.headers.get('content-type') || ''
      if (!contentType.toLowerCase().includes('text/html')) {
        clearTimeout(timeout)
        throw new HttpError(422, 'METADATA_UNSUPPORTED_CONTENT', '目標內容不是 HTML 頁面。')
      }

      let html
      try {
        html = await readLimitedBody(response, limits.maxBytes)
      } catch (error) {
        if (error.name === 'AbortError' || controller.signal.aborted) {
          throw new HttpError(504, 'METADATA_TIMEOUT', '取得頁面資訊逾時。')
        }
        throw error
      } finally {
        clearTimeout(timeout)
      }
      const $ = load(html)
      return {
        title: $('title').first().text().trim(),
        description: $('meta[name="description"]').attr('content')?.trim() || '',
      }
    }

    throw new HttpError(422, 'METADATA_TOO_MANY_REDIRECTS', '頁面轉址次數過多。')
  }

  return { retrieve }
}

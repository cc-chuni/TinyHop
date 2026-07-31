import http from 'node:http'
import https from 'node:https'
import { Readable } from 'node:stream'

function lookupError(hostname) {
  const error = new Error(`No validated address is available for ${hostname}`)
  error.code = 'ENOTFOUND'
  return error
}

export function createPinnedLookup(addresses) {
  const pinned = addresses.map(({ address, family }) => ({ address, family }))

  return (hostname, options, callback) => {
    const lookupOptions = typeof options === 'object' ? options : {}
    const done = typeof options === 'function' ? options : callback
    const candidates = lookupOptions.family
      ? pinned.filter(({ family }) => family === lookupOptions.family)
      : pinned

    if (!candidates.length) {
      done(lookupError(hostname))
      return
    }

    if (lookupOptions.all) {
      done(null, candidates)
      return
    }

    done(null, candidates[0].address, candidates[0].family)
  }
}

function responseHeaders(incomingHeaders) {
  const headers = new Headers()
  for (const [name, value] of Object.entries(incomingHeaders)) {
    if (Array.isArray(value)) {
      for (const item of value) headers.append(name, item)
    } else if (value !== undefined) {
      headers.set(name, value)
    }
  }
  return headers
}

export function pinnedFetch(url, options = {}, addresses = []) {
  return new Promise((resolve, reject) => {
    const client = url.protocol === 'https:' ? https : http
    const request = client.request(
      url,
      {
        method: 'GET',
        headers: options.headers,
        signal: options.signal,
        lookup: createPinnedLookup(addresses),
      },
      (incoming) => {
        const status = incoming.statusCode || 500
        const hasBody = status < 300 || status >= 400
        if (!hasBody) incoming.resume()
        const body = hasBody ? Readable.toWeb(incoming) : null
        resolve(
          new Response(body, {
            status,
            statusText: incoming.statusMessage,
            headers: responseHeaders(incoming.headers),
          }),
        )
      },
    )

    request.on('error', reject)
    request.end()
  })
}

const BACKEND_ORIGIN = 'https://tinyhop.onrender.com'

// 3-5s per design.md's timeout trade-off; recalibrate after measuring real warm-backend latency.
const TIMEOUT_MS = 4000

// Visual design mirrors client/src/components/LoadingScreen.vue — keep both in sync:
//   background #fdfdfc | spinner dot #e8a83c | orbit duration 2s
const LOADING_HTML = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8" />
<title>TinyHop</title>
<meta name="tinyhop-wake-proxy" content="loading" />
<style>
  html, body {
    margin: 0;
    height: 100%;
    background: #fdfdfc;
  }
  .loading-screen {
    position: fixed;
    inset: 0;
    z-index: 50;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3rem;
    background: #fdfdfc;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }
  .spinner {
    position: relative;
    width: 96px;
    height: 16px;
    transform: scale(1.44);
  }
  .spinner div {
    position: absolute;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    animation: spinner-orbit 2s infinite linear;
  }
  .spinner div:nth-child(1) { left: 0px; animation-delay: 0.15s; background-color: rgba(232, 168, 60, 0.9); }
  .spinner div:nth-child(2) { left: 20px; animation-delay: 0.3s; background-color: rgba(232, 168, 60, 0.8); }
  .spinner div:nth-child(3) { left: 40px; animation-delay: 0.45s; background-color: rgba(232, 168, 60, 0.7); }
  .spinner div:nth-child(4) { left: 60px; animation-delay: 0.6s; background-color: rgba(232, 168, 60, 0.6); }
  .spinner div:nth-child(5) { left: 80px; animation-delay: 0.75s; background-color: rgba(232, 168, 60, 0.5); }
  @keyframes spinner-orbit {
    0% { transform: rotate(0deg) translateX(-100%); }
    100% { transform: rotate(360deg) translateX(-100%); }
  }
  p {
    margin: 0;
    font-size: 1rem;
    font-weight: 500;
    color: #52525b;
    animation: pulse 2s ease-in-out infinite;
  }
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
  }
</style>
</head>
<body>
  <div class="loading-screen" role="status" aria-live="polite">
    <div class="spinner">
      <div></div><div></div><div></div><div></div><div></div>
    </div>
    <p>Loading...</p>
    <span class="sr-only">頁面載入中,正在喚醒服務</span>
  </div>
  <script>
    (function poll() {
      fetch(location.href, { cache: 'no-store' })
        .then(function (res) { return res.text() })
        .then(function (text) {
          if (text.indexOf('name="tinyhop-wake-proxy"') === -1) {
            location.reload()
          } else {
            setTimeout(poll, 2000)
          }
        })
        .catch(function () { setTimeout(poll, 2000) })
    })()
  </script>
</body>
</html>`

function buildForwardedHeaders(request) {
  const headers = new Headers(request.headers)

  const clientIp = request.headers.get('CF-Connecting-IP')
  if (clientIp) {
    const existing = headers.get('X-Forwarded-For')
    headers.set('X-Forwarded-For', existing ? `${existing}, ${clientIp}` : clientIp)
  }

  headers.delete('Host')
  return headers
}

async function forwardToBackend(request) {
  const url = new URL(request.url)
  const backendUrl = BACKEND_ORIGIN + url.pathname + url.search

  const init = {
    method: request.method,
    headers: buildForwardedHeaders(request),
    // manual: short-link redirects (public-link-resolution) must reach the
    // browser as a 3xx + Location, not be followed server-side by the Worker.
    redirect: 'manual',
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body
    init.duplex = 'half'
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS)
  init.signal = controller.signal

  try {
    const response = await fetch(backendUrl, init)
    clearTimeout(timeoutId)
    return response
  } catch {
    clearTimeout(timeoutId)
    return null
  }
}

// Render's own edge sometimes answers quickly with its own "waking up"
// placeholder page instead of hanging — a fast response that AbortController
// can't catch, and its log lines are drawn client-side by JS so they aren't
// present in the raw HTML we fetch. Instead of guessing what Render's
// placeholder contains, check whether the response IS actually TinyHop's
// app shell; anything else (HTML placeholder or otherwise) is treated as
// "not ready" so our own loading page (with retry) is shown instead.
async function isBackendReady(response) {
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('text/html')) return true

  const text = await response.clone().text()
  return text.includes('<title>TinyHop</title>')
}

export default {
  async fetch(request) {
    const response = await forwardToBackend(request)

    if (response && (await isBackendReady(response))) {
      return response
    }

    return new Response(LOADING_HTML, {
      status: 200,
      headers: { 'content-type': 'text/html; charset=UTF-8' },
    })
  },
}

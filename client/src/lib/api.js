export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase()
  const isMutation = method !== 'GET' && method !== 'HEAD'
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    ...(isMutation && options.body === undefined ? { body: '{}' } : {}),
    headers: {
      ...(isMutation ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(body.error?.message || '操作失敗，請稍後再試。')
    error.code = body.error?.code
    error.fields = body.error?.fields || {}
    error.status = response.status
    throw error
  }
  return body.data
}

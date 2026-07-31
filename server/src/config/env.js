const DEFAULT_PORT = 3000
const VALID_NODE_ENVS = new Set(['development', 'test', 'production'])

function parsePort(value) {
  if (value === undefined || value === '') return DEFAULT_PORT

  const port = Number(value)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535')
  }

  return port
}

function parseTrustProxyHops(value) {
  if (value === undefined || value === '') return 0

  const hops = Number(value)
  if (!Number.isInteger(hops) || hops < 0) {
    throw new Error('TRUST_PROXY_HOPS must be a non-negative integer')
  }

  return hops
}

export function loadEnv(source = process.env) {
  const nodeEnv = source.NODE_ENV || 'development'
  if (!VALID_NODE_ENVS.has(nodeEnv)) {
    throw new Error('NODE_ENV must be development, test, or production')
  }

  return Object.freeze({
    nodeEnv,
    port: parsePort(source.PORT),
    trustProxyHops: parseTrustProxyHops(source.TRUST_PROXY_HOPS),
    isProduction: nodeEnv === 'production',
    ownerCookieName: source.OWNER_COOKIE_NAME || 'tinyhop_owner',
    trustedOrigins: (source.APP_ORIGIN || 'http://localhost:5173,http://localhost:3000')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  })
}

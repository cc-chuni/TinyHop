import crypto from 'node:crypto'

const ALIAS_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789'

export function generateAlias(length = 7) {
  let alias = ''
  for (let index = 0; index < length; index += 1) {
    alias += ALIAS_CHARS[crypto.randomInt(ALIAS_CHARS.length)]
  }
  return alias
}

/**
 * Monta o cabeçalho `Authorization`. Alguns fronts guardam o token já com
 * "Bearer ", então o prefixo nunca é repetido.
 */
export function authorizationHeader (token) {
  const value = String(token ?? '').replace(/^(Bearer\s+)+/i, '').trim()

  return value ? `Bearer ${value}` : undefined
}

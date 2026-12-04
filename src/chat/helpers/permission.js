/*
 * Quem pode usar o chat: super usuário, ou quem tem `hub.mcp_access` na
 * empresa mãe atual (em `companyPermissions` do `/users/me`).
 *
 * As permissões chegam convertidas para camelCase (`hub.mcpAccess`); a forma
 * original também é aceita.
 */
const PERMISSIONS = ['hub.mcpAccess', 'hub.mcp_access']

export function canUseChat (user) {
  if (!user) return false
  if (user.isSuperuser) return true

  const permissions = user.companyPermissions?.[user.currentMainCompany]

  return Array.isArray(permissions) && permissions.some(permission => PERMISSIONS.includes(permission))
}

import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useOverlayNavigation } from 'asteroid'

import { getChatConfig } from '../config.js'
import { canUseChat as checkPermission } from '../helpers/permission.js'
import { CHAT_ROUTE_NAME } from '../routes.js'

/**
 * Entrada do chat no menu lateral (`bottomListItems` do `QasAppMenu`).
 *
 * Sem o chat ligado ou sem permissão, `chatMenuItems` é uma lista vazia e o
 * botão não aparece.
 *
 * @example
 * const { chatMenuItems } = useHubChat()
 * const appMenuProps = computed(() => ({ ...props, bottomListItems: [...chatMenuItems.value] }))
 */
export default function useHubChat () {
  const router = useRouter()
  const { getOverlayRoute } = useOverlayNavigation()

  const canUseChat = computed(() => {
    const config = getChatConfig()

    return Boolean(config) && checkPermission(config.getUser())
  })

  function openChat () {
    return router.push(getOverlayRoute({ name: CHAT_ROUTE_NAME }))
  }

  const chatMenuItems = computed(() => {
    if (!canUseChat.value) return []

    // `color: 'magic-ai'`: gradiente da IA no QasAppMenu (Asteroid >= 4.0.0-beta.5).
    return [{ icon: 'sym_r_auto_awesome', label: 'Assistente', color: 'magic-ai', onClick: openChat }]
  })

  return { canUseChat, chatMenuItems, openChat }
}

import { getChatConfig } from './config.js'
import { canUseChat } from './helpers/permission.js'

export const CHAT_ROUTE_NAME = 'HubChat'

// Acesso direto pela URL segue a mesma regra do botão: chat ligado e permissão.
function guardChatAccess () {
  const config = getChatConfig()

  return Boolean(config && canUseChat(config.getUser())) || '/'
}

/**
 * Rota da página do chat. Entra nos `children` da rota do layout principal
 * (a que usa o `QasLayout`), para abrir em overlay sobre a tela atual.
 *
 * @param {object} [meta] meta extra (ex.: `{ requiresAuth: true }` no nave-hub-client)
 */
export function createChatRoutes (meta = {}) {
  return [
    {
      name: CHAT_ROUTE_NAME,
      path: '/assistente/:chatId?',
      component: () => import('./pages/HubChatPage.vue'),
      beforeEnter: guardChatAccess,
      meta: {
        title: 'Assistente',
        useOverlay: true,
        ...meta
      }
    }
  ]
}

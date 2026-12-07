import piniaHubStore from '../store/pinia-hub-store.js'
import hubConfig from '../shared/default-hub-config.js'
import { createChat } from '../chat/index.js'

/*
 * Liga o chat ao que a extensão já tem: token e usuário da store do Hub.
 * Registrado só com `chat.enabled: true` no hub.config.js.
 *
 * URLs:
 * - Worker: `chat.workerUrl` no hub.config.js, se informado; senão, o local
 *   (ENVIRONMENT=local) ou o Worker publicado, único para os outros ambientes.
 * - Rotas de conversa: CHAT_API_URL, `chat.apiUrl` ou a base do produto (SERVER_BASE_URL)
 */
export default ({ app }) => {
  const { chat = {}, storeAdapter } = hubConfig

  const store = storeAdapter === 'pinia'
    ? piniaHubStore()
    : app.config.globalProperties.$store

  const hubState = () => storeAdapter === 'pinia' ? store : store.state.hub

  app.use(createChat({
    workerUrl: chat.workerUrl,
    apiUrl: import.meta.env.CHAT_API_URL || chat.apiUrl || import.meta.env.SERVER_BASE_URL,
    module: chat.module,
    shortcuts: chat.shortcuts,
    getToken: () => hubState().accessToken,
    getUser: () => hubState().user
  }))
}

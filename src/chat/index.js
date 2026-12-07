/*
 * Chat com IA, independente do boot e da store da extensão.
 *
 * Módulos: ligam pelo `hub.config.js` (`chat.enabled`) e importam de `hub/chat`.
 * nave-hub-client: importa de `@appnave/quasar-app-extension-hub/chat` e chama
 * `createChat` no próprio boot.
 */
export { createChat, getChatConfig, CHAT_MODULES, DEFAULT_SHORTCUTS } from './config.js'
export { createChatRoutes, CHAT_ROUTE_NAME } from './routes.js'
export { resolveWorkerUrl, LOCAL_WORKER_URL } from './worker-url.js'
export { canUseChat } from './helpers/permission.js'
export { default as useHubChat } from './composables/use-hub-chat.js'
export { default as useChatSession } from './composables/use-chat-session.js'
export { default as HubChatPage } from './pages/HubChatPage.vue'

import { shallowRef } from 'vue'

import { resolveWorkerUrl } from './worker-url.js'

/*
 * Configuração do chat, independente do boot e da store da extensão.
 *
 * Os módulos recebem a configuração pelo boot `chat` da extensão. O
 * nave-hub-client (que não usa a extensão) chama `createChat` no próprio boot,
 * com os dados do store dele.
 */

/** Valores aceitos em `module` (gravado na conversa). */
export const CHAT_MODULES = ['hub', 'vendas', 'crm', 'cadastros', 'minutas', 'relacionamento', 'assistencia']

export const DEFAULT_SHORTCUTS = [
  {
    icon: 'sym_r_badge',
    title: 'Quem sou eu',
    description: 'Seu usuário, empresa mãe e permissões.',
    prompt: 'Quem sou eu no Nave?'
  },
  {
    icon: 'sym_r_person_search',
    title: 'Aguardando vínculo',
    description: 'Usuários aprovados sem empresa.',
    prompt: 'Quais usuários estão aguardando vínculo com empresa?'
  },
  {
    icon: 'sym_r_pending_actions',
    title: 'Cadastros pendentes',
    description: 'Aprovações na fila.',
    prompt: 'Quantos cadastros estão pendentes de aprovação?'
  },
  {
    icon: 'sym_r_shield_person',
    title: 'Papéis da empresa',
    description: 'Papéis disponíveis e seus níveis.',
    prompt: 'Quais papéis existem na empresa?'
  }
]

const chatConfig = shallowRef(null)

function withoutTrailingSlash (url) {
  return String(url).replace(/\/+$/, '')
}

function assert (condition, message) {
  if (!condition) {
    throw new Error(`[hub/chat] ${message}`)
  }
}

/**
 * Valida a configuração e devolve o plugin Vue do chat.
 *
 * Erro de código (módulo inválido, funções faltando) lança na hora. Falta de
 * URL é questão de ambiente: o chat só fica desligado, sem derrubar o app.
 *
 * @param {object} options
 * @param {string} options.apiUrl Base URL das rotas de conversa (a do produto).
 * @param {string} options.module Módulo atual (ex.: "vendas").
 * @param {() => string} options.getToken Token da sessão.
 * @param {() => object} options.getUser Usuário do `/users/me`.
 * @param {string} [options.workerUrl] URL do Worker. Padrão: local ou o Worker publicado, pelo `environment`.
 * @param {string} [options.environment] `ENVIRONMENT` do front. Padrão: `import.meta.env.ENVIRONMENT`.
 * @param {Array} [options.shortcuts] Atalhos da tela inicial.
 */
export function createChat (options = {}) {
  const {
    apiUrl,
    module,
    getToken,
    getUser,
    shortcuts = DEFAULT_SHORTCUTS,
    environment = import.meta.env?.ENVIRONMENT
  } = options

  assert(CHAT_MODULES.includes(module), `"module" precisa ser um destes: ${CHAT_MODULES.join(', ')}.`)
  assert(typeof getToken === 'function', '"getToken" precisa ser uma função.')
  assert(typeof getUser === 'function', '"getUser" precisa ser uma função.')

  const workerUrl = resolveWorkerUrl({ workerUrl: options.workerUrl, environment })
  const missing = [!workerUrl && 'workerUrl', !apiUrl && 'apiUrl'].filter(Boolean)

  if (missing.length) {
    console.warn(`[hub/chat] Chat desligado: falta ${missing.join(' e ')} no ambiente "${environment ?? 'desconhecido'}".`)

    return { install () {} }
  }

  const config = Object.freeze({
    workerUrl: withoutTrailingSlash(workerUrl),
    apiUrl: withoutTrailingSlash(apiUrl),
    module,
    getToken,
    getUser,
    shortcuts
  })

  return {
    install () {
      chatConfig.value = config
    }
  }
}

/** Configuração atual, ou `null` quando o chat não foi ligado. */
export function getChatConfig () {
  return chatConfig.value
}

export function requireChatConfig () {
  const config = getChatConfig()

  assert(config, 'o chat não foi configurado. Ligue "chat.enabled" no hub.config.js ou chame "createChat".')

  return config
}

/** Só para testes. */
export function resetChatConfig () {
  chatConfig.value = null
}

import axios from 'axios'

import { authorizationHeader } from './helpers/token.js'

/*
 * Rotas de conversa na base URL do produto (contrato: retornos-api-chat-ia).
 * Instância própria do axios: o token vem do `getToken` de cada requisição e
 * os interceptadores globais (ex.: redirecionar no 403) não interferem no chat.
 */

const CHATS_LIMIT = 50
const MESSAGES_LIMIT = 50

/**
 * @param {{ apiUrl: string, getToken: () => string, adapter?: Function }} options
 * `adapter` só existe para os testes.
 */
export function createChatApi ({ apiUrl, getToken, adapter }) {
  const http = axios.create({
    baseURL: apiUrl,

    // Alguns fronts mudam o `validateStatus` global (ex.: deslogar no 401).
    // O chat trata os próprios erros, com avisos na tela.
    validateStatus: status => status >= 200 && status < 300,

    ...(adapter && { adapter })
  })

  http.interceptors.request.use(config => {
    const authorization = authorizationHeader(getToken())

    if (authorization) {
      config.headers.Authorization = authorization
    }

    return config
  })

  const chatPath = id => `/chats/${encodeURIComponent(id)}`

  return {
    async listChats ({ search } = {}) {
      const { data } = await http.get('/chats', { params: { limit: CHATS_LIMIT, offset: 0, search } })

      return data.results ?? []
    },

    async createChat ({ title, module }) {
      const { data } = await http.post('/chats', { title, module })

      return data.result
    },

    async renameChat (id, title) {
      const { data } = await http.patch(chatPath(id), { title })

      return { chat: data.result, text: data.status?.text }
    },

    async deleteChat (id) {
      const { data } = await http.delete(chatPath(id))

      return { text: data.status?.text }
    },

    /** Mais novas primeiro, como a rota devolve. */
    async listMessages (id) {
      const { data } = await http.get(`${chatPath(id)}/messages`, { params: { limit: MESSAGES_LIMIT, offset: 0 } })

      return data.results ?? []
    }
  }
}

import { useChat } from '@ai-sdk/vue'
import { DefaultChatTransport } from 'ai'
import { computed, nextTick, ref, shallowRef } from 'vue'
import { NotifyError, NotifySuccess } from 'asteroid'

import { createChatApi } from '../api.js'
import { requireChatConfig } from '../config.js'
import { noticeFromError, parseChatError } from '../helpers/errors.js'
import { findRetry, markLastAnswerAborted, titleFromText, toUIMessages } from '../helpers/messages.js'
import { authorizationHeader } from '../helpers/token.js'

const DRAFT_ID = 'draft'

function timeZone () {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    return undefined
  }
}

/**
 * Estado e ações da página do chat: liga o `QasChat` às rotas de conversa e
 * ao Worker. A navegação (URL com o id da conversa) fica com a página, pelo
 * `onChatChange`.
 *
 * @param {object} options
 * @param {(chatId: string) => void} options.onChatChange chamado quando a conversa ativa muda por ação da pessoa
 */
export default function useChatSession ({ onChatChange = () => {} } = {}) {
  const config = requireChatConfig()
  const api = createChatApi(config)

  const chats = ref([])
  const activeChatId = ref('')
  const loadingChats = ref(false)
  const loadingMessages = ref(false)
  const lastError = shallowRef(null)

  // Mensagens iniciais de cada conversa aberta, lidas pelo useChat ao recriar.
  const initialMessages = new Map()

  const transport = new DefaultChatTransport({
    api: `${config.workerUrl}/api/chat`,

    // O Worker recebe só a pergunta nova; o histórico ele lê do back.
    prepareSendMessagesRequest: ({ id, messages }) => ({
      headers: { Authorization: authorizationHeader(config.getToken()) },
      body: {
        chatId: id,
        module: config.module,
        trigger: 'submit-message',
        locale: 'pt-BR',
        timeZone: timeZone(),
        message: messages.at(-1)
      }
    })
  })

  // Trocar `activeChatId` recria a conversa do useChat com as mensagens dela.
  const chat = useChat(() => ({
    id: activeChatId.value || DRAFT_ID,
    messages: initialMessages.get(activeChatId.value) ?? [],
    transport,

    onError: (error) => {
      lastError.value = parseChatError(error)
    },

    onFinish: () => touchChat(activeChatId.value)
  }))

  const notice = computed(() => noticeFromError(lastError.value ?? undefined))

  const chatProps = computed(() => ({
    activeChatId: activeChatId.value,
    chats: chats.value,
    loadingChats: loadingChats.value,
    loadingMessages: loadingMessages.value,
    messages: chat.messages.value,
    notice: notice.value,
    shortcuts: config.shortcuts,
    status: chat.status.value
  }))

  // functions
  function touchChat (id) {
    if (!id) return

    const updatedAt = new Date().toISOString()
    const current = chats.value.find(item => item.id === id)

    if (!current) return

    chats.value = [{ ...current, updatedAt }, ...chats.value.filter(item => item.id !== id)]
  }

  async function activate (id, messages = []) {
    await chat.stop()

    initialMessages.clear()
    initialMessages.set(id, messages)
    activeChatId.value = id
    lastError.value = null

    // Espera o useChat recriar a conversa antes de usar.
    await nextTick()
  }

  function handleError (error, { silent = false } = {}) {
    const parsed = parseChatError(error)

    if (noticeFromError(parsed)) {
      lastError.value = parsed
    } else if (!silent) {
      NotifyError(parsed.text)
    }

    return parsed
  }

  async function loadChats () {
    loadingChats.value = true

    try {
      chats.value = await api.listChats()
    } catch (error) {
      handleError(error)
    } finally {
      loadingChats.value = false
    }
  }

  /**
   * Abre uma conversa pelo id (ou a tela inicial, sem id).
   * Conversa que não existe (ou é de outra empresa mãe) volta para a inicial.
   */
  async function openChat (id = '') {
    if (id === activeChatId.value) return

    if (!id) {
      await activate('')
      return
    }

    loadingMessages.value = true

    try {
      const results = await api.listMessages(id)

      await activate(id, toUIMessages(results))
    } catch (error) {
      const { status } = handleError(error)

      if (status === 404) {
        chats.value = chats.value.filter(item => item.id !== id)
        await activate('')
        onChatChange('')
      }
    } finally {
      loadingMessages.value = false
    }
  }

  async function send (text) {
    lastError.value = null

    if (!activeChatId.value) {
      try {
        const created = await api.createChat({ title: titleFromText(text), module: config.module })

        chats.value = [created, ...chats.value]
        await activate(created.id)
        onChatChange(created.id)
      } catch (error) {
        handleError(error)
        return
      }
    }

    chat.sendMessage({ text })
  }

  async function stop () {
    await chat.stop()

    chat.messages.value = markLastAnswerAborted(chat.messages.value)
  }

  // Sem "gerar outra resposta" no piloto: tira a resposta com erro e reenvia a pergunta.
  function retry (messageId) {
    const retryData = findRetry(chat.messages.value, messageId)

    if (!retryData) return

    lastError.value = null
    chat.messages.value = retryData.messages
    chat.sendMessage({ text: retryData.text })
  }

  async function newChat () {
    await activate('')
    onChatChange('')
  }

  async function selectChat (id) {
    await openChat(id)

    if (activeChatId.value === id) {
      onChatChange(id)
    }
  }

  async function renameChat ({ id, title }) {
    try {
      const { chat: updated, text } = await api.renameChat(id, title)

      chats.value = chats.value.map(item => item.id === id ? { ...item, ...updated } : item)
      NotifySuccess(text || 'Conversa renomeada.')
    } catch (error) {
      handleError(error)
    }
  }

  async function deleteChat (id) {
    try {
      const { text } = await api.deleteChat(id)

      chats.value = chats.value.filter(item => item.id !== id)
      NotifySuccess(text || 'Conversa excluída.')

      if (activeChatId.value === id) {
        await newChat()
      }
    } catch (error) {
      handleError(error)
    }
  }

  // Nomes dos eventos do QasChat, para usar com `v-on="chatEvents"`.
  const chatEvents = {
    send,
    stop,
    retry,
    'new-chat': newChat,
    'select-chat': selectChat,
    'rename-chat': renameChat,
    'delete-chat': deleteChat
  }

  return {
    activeChatId,
    chatEvents,
    chatProps,
    loadChats,
    openChat,
    stop
  }
}

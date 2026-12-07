import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createUIMessageStream, createUIMessageStreamResponse } from 'ai'

import { NotifyError, NotifySuccess } from 'asteroid'
import { createChat, resetChatConfig } from '../../src/chat/config.js'
import useChatSession from '../../src/chat/composables/use-chat-session.js'

// Back simulado das rotas de conversa.
const back = vi.hoisted(() => ({ chats: [], messages: {}, failNext: null }))

vi.mock('../../src/chat/api.js', () => ({
  createChatApi: () => {
    const maybeFail = () => {
      if (!back.failNext) return

      const error = new Error('fail')

      error.response = back.failNext
      back.failNext = null
      throw error
    }

    return {
      listChats: async () => { maybeFail(); return back.chats },
      createChat: async ({ title, module }) => {
        maybeFail()

        const chat = { id: `c${back.chats.length + 1}`, title, module, updatedAt: '2026-12-04T00:00:00Z' }

        back.chats.unshift(chat)
        back.messages[chat.id] = []

        return chat
      },
      renameChat: async (id, title) => { maybeFail(); return { chat: { id, title }, text: 'Conversa renomeada.' } },
      deleteChat: async () => { maybeFail(); return { text: 'Conversa excluída.' } },
      listMessages: async (id) => { maybeFail(); return back.messages[id] ?? [] }
    }
  }
}))

function workerAnswer (text) {
  return createUIMessageStreamResponse({
    stream: createUIMessageStream({
      execute: ({ writer }) => {
        writer.write({ type: 'start', messageId: 'resp-1' })
        writer.write({ type: 'text-start', id: 't1' })
        writer.write({ type: 'text-delta', id: 't1', delta: text })
        writer.write({ type: 'text-end', id: 't1' })
        writer.write({ type: 'finish' })
      }
    })
  })
}

async function until (condition) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (condition()) return

    await new Promise(resolve => setTimeout(resolve, 5))
  }

  throw new Error('condição não aconteceu')
}

describe('useChatSession', () => {
  let fetch
  let onChatChange

  beforeEach(() => {
    back.chats = []
    back.messages = {}
    back.failNext = null

    createChat({
      workerUrl: 'http://worker.test',
      apiUrl: 'http://api.test',
      module: 'vendas',
      getToken: () => 'abc',
      getUser: () => ({ isSuperuser: true })
    }).install()

    fetch = vi.fn(async () => workerAnswer('Olá!'))
    vi.stubGlobal('fetch', fetch)
    onChatChange = vi.fn()
    NotifyError.mockClear()
    NotifySuccess.mockClear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    resetChatConfig()
  })

  it('cria a conversa na primeira pergunta e manda só a pergunta nova ao Worker', async () => {
    const session = useChatSession({ onChatChange })

    await session.chatEvents.send('Quem sou eu?')
    await until(() => session.chatProps.value.status === 'ready' && session.chatProps.value.messages.length === 2)

    expect(back.chats[0]).toMatchObject({ id: 'c1', title: 'Quem sou eu?', module: 'vendas' })
    expect(onChatChange).toHaveBeenCalledWith('c1')
    expect(session.chatProps.value.activeChatId).toBe('c1')

    const [url, init] = fetch.mock.calls[0]
    const body = JSON.parse(init.body)

    expect(url).toBe('http://worker.test/api/chat')
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer abc')
    expect(body).toMatchObject({ chatId: 'c1', module: 'vendas', trigger: 'submit-message', locale: 'pt-BR' })
    expect(body.message).toMatchObject({ role: 'user', parts: [{ type: 'text', text: 'Quem sou eu?' }] })
    expect(body).not.toHaveProperty('messages')
    expect(body).not.toHaveProperty('model')

    expect(session.chatProps.value.messages[1].parts.find(part => part.type === 'text').text).toBe('Olá!')
  })

  it('abre uma conversa existente com o histórico do back', async () => {
    back.chats = [{ id: 'c9', title: 'Antiga', updatedAt: '2026-12-01T00:00:00Z' }]
    back.messages.c9 = [
      { id: 'm2', role: 'assistant', parts: [{ type: 'text', text: 'resposta' }], meta: { aborted: true } },
      { id: 'm1', role: 'user', parts: [{ type: 'text', text: 'pergunta' }], meta: null }
    ]

    const session = useChatSession({ onChatChange })

    await session.loadChats()
    await session.openChat('c9')

    expect(session.chatProps.value.chats).toHaveLength(1)
    expect(session.chatProps.value.activeChatId).toBe('c9')
    expect(session.chatProps.value.messages.map(message => message.id)).toEqual(['m1', 'm2'])
    expect(session.chatProps.value.messages[1].metadata.aborted).toBe(true)
  })

  it('volta para a tela inicial quando a conversa não existe (404)', async () => {
    back.failNext = { status: 404, data: { status: { code: 404, text: 'Conversa não encontrada.' } } }

    const session = useChatSession({ onChatChange })

    await session.openChat('sumiu')

    expect(session.chatProps.value.activeChatId).toBe('')
    expect(onChatChange).toHaveBeenCalledWith('')
    expect(NotifyError).toHaveBeenCalledWith('Conversa não encontrada.')
  })

  it('bloqueia o campo quando o Worker responde 503', async () => {
    fetch.mockImplementation(async () => new Response(
      JSON.stringify({ status: { code: 503, text: 'O assistente está indisponível no momento.' } }),
      { status: 503 }
    ))

    const session = useChatSession({ onChatChange })

    await session.chatEvents.send('oi')
    await until(() => session.chatProps.value.notice)

    expect(session.chatProps.value.notice).toMatchObject({ type: 'blocked', title: 'Assistente indisponível' })
  })

  it('renomeia e exclui conversas com aviso', async () => {
    back.chats = [{ id: 'c1', title: 'A' }, { id: 'c2', title: 'B' }]

    const session = useChatSession({ onChatChange })

    await session.loadChats()
    await session.chatEvents['rename-chat']({ id: 'c1', title: 'Novo' })
    await session.chatEvents['delete-chat']('c2')

    expect(session.chatProps.value.chats).toEqual([{ id: 'c1', title: 'Novo' }])
    expect(NotifySuccess).toHaveBeenCalledWith('Conversa renomeada.')
    expect(NotifySuccess).toHaveBeenCalledWith('Conversa excluída.')
  })

  it('tenta de novo reenviando a pergunta', async () => {
    fetch.mockImplementationOnce(async () => new Response('boom', { status: 500 }))

    const session = useChatSession({ onChatChange })

    await session.chatEvents.send('pergunta')
    await until(() => session.chatProps.value.status === 'error')

    expect(session.chatProps.value.notice).toBeNull()

    const question = session.chatProps.value.messages.at(-1)

    session.chatEvents.retry(question.id)
    await until(() => session.chatProps.value.status === 'ready' && session.chatProps.value.messages.length === 2)

    expect(fetch).toHaveBeenCalledTimes(2)
    expect(session.chatProps.value.messages.map(message => message.role)).toEqual(['user', 'assistant'])
  })
})

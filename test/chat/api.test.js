import { describe, expect, it, vi } from 'vitest'

import { createChatApi } from '../../src/chat/api.js'

function fakeAdapter (handler) {
  return vi.fn(async config => {
    const { status = 200, data } = await handler(config)

    if (status >= 400) {
      const error = new Error(`Request failed with status code ${status}`)

      error.response = { status, data, config }
      throw error
    }

    return { status, data, headers: {}, config, statusText: 'OK' }
  })
}

describe('createChatApi', () => {
  it('chama a base do produto com o token e os parâmetros combinados', async () => {
    const adapter = fakeAdapter(() => ({ data: { status: { code: 200 }, count: 1, results: [{ id: 'c1' }] } }))
    const api = createChatApi({ apiUrl: 'https://vendas.test/api', getToken: () => 'Bearer abc', adapter })

    expect(await api.listChats()).toEqual([{ id: 'c1' }])

    const [config] = adapter.mock.calls[0]

    expect(config.baseURL).toBe('https://vendas.test/api')
    expect(config.url).toBe('/chats')
    expect(config.params).toEqual({ limit: 50, offset: 0, search: undefined })
    expect(config.headers.Authorization).toBe('Bearer abc')
  })

  it('cria, renomeia, exclui e lista mensagens', async () => {
    const adapter = fakeAdapter(({ method, url, data }) => {
      const body = data ? JSON.parse(data) : {}

      if (method === 'post') return { data: { status: { code: 200 }, result: { id: 'c1', ...body } } }
      if (method === 'patch') return { data: { status: { code: 200, text: 'Conversa renomeada.' }, result: { id: 'c1', ...body } } }
      if (method === 'delete') return { data: { status: { code: 200, text: 'Conversa excluída.' } } }
      if (url === '/chats/c1/messages') return { data: { status: { code: 200 }, results: [{ id: 'm1' }] } }
    })

    const api = createChatApi({ apiUrl: 'https://x.test', getToken: () => 'abc', adapter })

    expect(await api.createChat({ title: 'Oi', module: 'crm' })).toEqual({ id: 'c1', title: 'Oi', module: 'crm' })
    expect(await api.renameChat('c1', 'Novo')).toEqual({ chat: { id: 'c1', title: 'Novo' }, text: 'Conversa renomeada.' })
    expect(await api.deleteChat('c1')).toEqual({ text: 'Conversa excluída.' })
    expect(await api.listMessages('c1')).toEqual([{ id: 'm1' }])
  })

  it('propaga o erro com a resposta do back', async () => {
    const adapter = fakeAdapter(() => ({ status: 404, data: { status: { code: 404, text: 'Conversa não encontrada.' } } }))
    const api = createChatApi({ apiUrl: 'https://x.test', getToken: () => 'abc', adapter })

    await expect(api.listMessages('c9')).rejects.toMatchObject({ response: { status: 404 } })
  })
})

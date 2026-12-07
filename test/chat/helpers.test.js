import { describe, expect, it } from 'vitest'

import { canUseChat } from '../../src/chat/helpers/permission.js'
import { authorizationHeader } from '../../src/chat/helpers/token.js'
import { noticeFromError, parseChatError } from '../../src/chat/helpers/errors.js'
import { findRetry, markLastAnswerAborted, titleFromText, toUIMessages } from '../../src/chat/helpers/messages.js'

describe('canUseChat', () => {
  const company = 'empresa-1'

  it('libera super usuário', () => {
    expect(canUseChat({ isSuperuser: true })).toBe(true)
  })

  it('exige hub.mcp_access na empresa mãe atual', () => {
    expect(canUseChat({ currentMainCompany: company, companyPermissions: { [company]: ['hub.mcpAccess'] } })).toBe(true)
    expect(canUseChat({ currentMainCompany: company, companyPermissions: { [company]: ['hub.mcp_access'] } })).toBe(true)
    expect(canUseChat({ currentMainCompany: company, companyPermissions: { outra: ['hub.mcpAccess'] } })).toBe(false)
    expect(canUseChat({ currentMainCompany: company, companyPermissions: { [company]: ['hub.users'] } })).toBe(false)
  })

  it('nega sem usuário', () => {
    expect(canUseChat(undefined)).toBe(false)
    expect(canUseChat({})).toBe(false)
  })
})

describe('authorizationHeader', () => {
  it('não repete o prefixo Bearer', () => {
    expect(authorizationHeader('abc')).toBe('Bearer abc')
    expect(authorizationHeader('Bearer abc')).toBe('Bearer abc')
    expect(authorizationHeader('')).toBeUndefined()
    expect(authorizationHeader(null)).toBeUndefined()
  })
})

describe('parseChatError', () => {
  it('lê erro do axios', () => {
    const error = { response: { status: 404, data: { status: { code: 404, text: 'Conversa não encontrada.' } } } }

    expect(parseChatError(error)).toMatchObject({ status: 404, text: 'Conversa não encontrada.' })
  })

  it('lê erro do Worker vindo do useChat (JSON na mensagem)', () => {
    const error = new Error(JSON.stringify({ status: { code: 429, text: 'Limite.' }, metadata: { resetsAt: '2026-12-05T03:00:00Z' } }))

    expect(parseChatError(error)).toMatchObject({ status: 429, text: 'Limite.', metadata: { resetsAt: '2026-12-05T03:00:00Z' } })
  })

  it('usa texto padrão quando não há envelope', () => {
    expect(parseChatError(new Error('Failed to fetch'))).toMatchObject({ status: 0, text: 'Não foi possível falar com o servidor. Tente de novo.' })
    expect(parseChatError({ response: { status: 503 } }).text).toBe('O assistente está indisponível no momento.')
  })
})

describe('noticeFromError', () => {
  it('bloqueia o campo em 401, 403, 429 e 503', () => {
    for (const status of [401, 403, 429, 503]) {
      expect(noticeFromError({ status, text: 'x' })?.type).toBe('blocked')
    }
  })

  it('mostra quando o limite volta', () => {
    const notice = noticeFromError({ status: 429, text: 'Limite.', metadata: { resetsAt: '2026-12-05T03:00:00Z' } })

    expect(notice.message).toMatch(/^Limite\. Volta a funcionar em /)
  })

  it('deixa o QasChat resolver os outros erros', () => {
    expect(noticeFromError({ status: 0 })).toBeNull()
    expect(noticeFromError({ status: 500 })).toBeNull()
    expect(noticeFromError()).toBeNull()
  })
})

describe('mensagens', () => {
  it('monta o título com o começo da pergunta', () => {
    expect(titleFromText('  Quais   usuários\nestão sem papel? ')).toBe('Quais usuários estão sem papel?')
    expect(titleFromText('a'.repeat(300))).toHaveLength(255)
  })

  it('converte as mensagens do back em ordem cronológica', () => {
    const results = [
      { id: '2', role: 'assistant', parts: [{ type: 'text', text: 'oi' }], meta: { finishReason: 'stop', aborted: true } },
      { id: '1', role: 'user', parts: [{ type: 'text', text: 'olá' }], meta: null },
      { id: '0', role: 'assistant', parts: [] }
    ]

    expect(toUIMessages(results)).toEqual([
      { id: '1', role: 'user', parts: [{ type: 'text', text: 'olá' }] },
      { id: '2', role: 'assistant', parts: [{ type: 'text', text: 'oi' }], metadata: { finishReason: 'stop', aborted: true } }
    ])
  })

  it('encontra a pergunta para tentar de novo', () => {
    const messages = [
      { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'primeira' }] },
      { id: 'a1', role: 'assistant', parts: [] },
      { id: 'u2', role: 'user', parts: [{ type: 'text', text: 'segunda' }] },
      { id: 'a2', role: 'assistant', parts: [] }
    ]

    expect(findRetry(messages, 'a2')).toEqual({ text: 'segunda', messages: messages.slice(0, 2) })
    expect(findRetry(messages, 'u2')).toEqual({ text: 'segunda', messages: messages.slice(0, 2) })
    expect(findRetry(messages, 'nao-existe')).toBeNull()
  })

  it('marca a última resposta como interrompida', () => {
    const messages = [{ id: 'u', role: 'user', parts: [] }, { id: 'a', role: 'assistant', parts: [], metadata: { x: 1 } }]

    expect(markLastAnswerAborted(messages).at(-1).metadata).toEqual({ x: 1, aborted: true })
    expect(markLastAnswerAborted(messages.slice(0, 1))).toEqual(messages.slice(0, 1))
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'

import { createChat, getChatConfig, requireChatConfig, resetChatConfig } from '../../src/chat/config.js'

const valid = {
  workerUrl: 'http://localhost:8787/',
  apiUrl: 'http://localhost:8787/mock-api/',
  module: 'vendas',
  getToken: () => 'token',
  getUser: () => ({})
}

describe('createChat', () => {
  afterEach(resetChatConfig)

  it('guarda a configuração ao instalar o plugin', () => {
    expect(getChatConfig()).toBeNull()

    createChat(valid).install()

    expect(getChatConfig()).toMatchObject({
      workerUrl: 'http://localhost:8787',
      apiUrl: 'http://localhost:8787/mock-api',
      module: 'vendas'
    })
    expect(getChatConfig().shortcuts.length).toBeGreaterThan(0)
  })

  it('usa o Worker local quando não informado e o ambiente é local', () => {
    createChat({ ...valid, workerUrl: undefined, environment: 'local' }).install()

    expect(getChatConfig().workerUrl).toBe('http://localhost:8787')
  })

  it('desliga o chat sem derrubar o app quando falta URL', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    createChat({ ...valid, workerUrl: undefined, environment: 'production' }).install()
    createChat({ ...valid, apiUrl: '' }).install()

    expect(getChatConfig()).toBeNull()
    expect(warn).toHaveBeenCalledTimes(2)

    warn.mockRestore()
  })

  it.each([
    [{ module: 'outro' }, /module/],
    [{ getToken: 'abc' }, /getToken/],
    [{ getUser: null }, /getUser/]
  ])('recusa configuração inválida (%j)', (override, message) => {
    expect(() => createChat({ ...valid, ...override })).toThrow(message)
  })

  it('explica quando o chat não foi ligado', () => {
    expect(() => requireChatConfig()).toThrow(/não foi configurado/)
  })
})

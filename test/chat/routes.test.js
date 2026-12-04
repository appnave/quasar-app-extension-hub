import { afterEach, describe, expect, it } from 'vitest'

import { createChat, resetChatConfig } from '../../src/chat/config.js'
import { createChatRoutes } from '../../src/chat/routes.js'

function install (user) {
  createChat({
    workerUrl: 'http://worker.test',
    apiUrl: 'http://api.test',
    module: 'hub',
    getToken: () => 'abc',
    getUser: () => user
  }).install()
}

describe('createChatRoutes', () => {
  afterEach(resetChatConfig)

  const [route] = createChatRoutes({ requiresAuth: true })

  it('abre em overlay e mantém o meta extra', () => {
    expect(route).toMatchObject({ name: 'HubChat', path: '/assistente/:chatId?', meta: { useOverlay: true, requiresAuth: true } })
  })

  it('libera quem tem permissão', () => {
    install({ isSuperuser: true })

    expect(route.beforeEnter()).toBe(true)
  })

  it('manda para a home sem permissão ou sem chat ligado', () => {
    expect(route.beforeEnter()).toBe('/')

    install({ currentMainCompany: 'c1', companyPermissions: { c1: [] } })

    expect(route.beforeEnter()).toBe('/')
  })
})

import { describe, expect, it } from 'vitest'

import { DEPLOYED_WORKER_URL, LOCAL_WORKER_URL, resolveWorkerUrl } from '../../src/chat/worker-url.js'

describe('resolveWorkerUrl', () => {
  it('usa o Worker local só no ambiente local', () => {
    expect(resolveWorkerUrl({ environment: 'local' })).toBe(LOCAL_WORKER_URL)
  })

  it('usa o Worker publicado nos outros ambientes', () => {
    for (const environment of ['develop', 'development', 'temporary', 'release', 'production', undefined]) {
      expect(resolveWorkerUrl({ environment })).toBe(DEPLOYED_WORKER_URL)
    }
  })

  it('respeita a URL explícita', () => {
    expect(resolveWorkerUrl({ workerUrl: 'https://preview.test', environment: 'local' })).toBe('https://preview.test')
  })
})

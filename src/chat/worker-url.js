/*
 * Endereço do Worker do chat. Há um Worker publicado para todos os ambientes;
 * só o ambiente local usa o Worker rodando na máquina (`wrangler dev`).
 */

export const LOCAL_WORKER_URL = 'http://localhost:8787'

// TODO: preencher com a URL do Worker publicado no Cloudflare.
// Enquanto estiver vazia, o chat fica desligado fora do ambiente local.
export const DEPLOYED_WORKER_URL = ''

/**
 * @param {object} options
 * @param {string} [options.workerUrl] URL explícita (tem prioridade).
 * @param {string} [options.environment] `ENVIRONMENT` do front (ex.: "local").
 */
export function resolveWorkerUrl ({ workerUrl, environment } = {}) {
  if (workerUrl) return workerUrl

  return environment === 'local' ? LOCAL_WORKER_URL : DEPLOYED_WORKER_URL
}

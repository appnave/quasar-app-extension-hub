/*
 * Erros do chat no envelope dos produtos (`{ status: { code, text } }`),
 * vindos das rotas de conversa (axios) ou do Worker (useChat).
 * A tela decide só pelo status.
 */

const DEFAULT_TEXT = {
  400: 'Não foi possível concluir. Verifique os dados e tente de novo.',
  401: 'Sua sessão expirou. Entre novamente para continuar.',
  403: 'Você não tem acesso ao assistente.',
  404: 'Esta conversa não existe mais ou não está disponível nesta empresa.',
  429: 'Você atingiu o limite de uso de hoje.',
  503: 'O assistente está indisponível no momento.'
}

const FALLBACK_TEXT = 'Não foi possível falar com o servidor. Tente de novo.'

function parseJson (value) {
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

/**
 * Normaliza um erro em `{ status, text, metadata, errors }`.
 * Aceita erro do axios (`response`) e do useChat (`message` com o JSON do Worker).
 */
export function parseChatError (error) {
  const data = error?.response?.data ?? parseJson(error?.message)
  const status = error?.response?.status ?? data?.status?.code ?? 0

  return {
    status,
    text: data?.status?.text || DEFAULT_TEXT[status] || FALLBACK_TEXT,
    metadata: data?.metadata,
    errors: data?.errors
  }
}

function formatTime (value) {
  if (!value) return ''

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

/**
 * Aviso do `QasChat` para um erro, ou `null` quando o próprio componente
 * resolve (erro comum: mostra "Tentar novamente").
 */
export function noticeFromError ({ status, text, metadata } = {}) {
  if (status === 401) {
    return { type: 'blocked', title: 'Sessão expirada', message: DEFAULT_TEXT[401] }
  }

  if (status === 403) {
    return { type: 'blocked', title: 'Sem acesso', message: text }
  }

  if (status === 429) {
    const time = formatTime(metadata?.resetsAt)

    return {
      type: 'blocked',
      title: 'Limite diário atingido',
      message: time ? `${text} Volta a funcionar em ${time}.` : text
    }
  }

  if (status === 503) {
    return { type: 'blocked', title: 'Assistente indisponível', message: text }
  }

  return null
}

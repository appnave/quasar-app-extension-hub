export const TITLE_MAX_LENGTH = 255

/** Título provisório da conversa: o começo da primeira pergunta. */
export function titleFromText (text) {
  const title = String(text ?? '').replace(/\s+/g, ' ').trim()

  return title.length > TITLE_MAX_LENGTH
    ? `${title.slice(0, TITLE_MAX_LENGTH - 1)}…`
    : title
}

/**
 * Mensagens do back (mais novas primeiro) → `UIMessage` em ordem cronológica.
 * `meta.aborted` vira `metadata.aborted`, que o `QasChat` usa para o aviso de
 * resposta interrompida.
 */
export function toUIMessages (results = []) {
  return [...results]
    .reverse()
    .filter(message => message.parts?.length)
    .map(({ id, role, parts, meta }) => ({
      id,
      role,
      parts,
      ...(meta && { metadata: { finishReason: meta.finishReason, aborted: Boolean(meta.aborted) } })
    }))
}

/** Texto de uma mensagem da pessoa. */
export function messageText (message) {
  return (message?.parts ?? [])
    .filter(part => part.type === 'text')
    .map(part => part.text)
    .join('\n')
}

/**
 * Para "Tentar novamente": a pergunta a reenviar e as mensagens que ficam.
 * `messageId` é a resposta com erro, ou a própria pergunta quando o erro veio
 * antes de existir resposta.
 */
export function findRetry (messages, messageId) {
  const index = messages.findIndex(message => message.id === messageId)

  if (index === -1) return null

  const candidates = messages.slice(0, messages[index].role === 'user' ? index + 1 : index)
  const question = candidates.findLast(message => message.role === 'user')

  if (!question) return null

  return {
    text: messageText(question),
    messages: messages.slice(0, messages.indexOf(question))
  }
}

/** Marca a última resposta como interrompida (o useChat não marca sozinho). */
export function markLastAnswerAborted (messages) {
  const last = messages.at(-1)

  if (last?.role !== 'assistant') return messages

  return [
    ...messages.slice(0, -1),
    { ...last, metadata: { ...last.metadata, aborted: true } }
  ]
}

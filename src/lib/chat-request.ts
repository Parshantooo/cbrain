// The body the browser sends to /api/chat. The v7 DefaultChatTransport adds id, trigger and
// messageId by default; the server body is strict, so the client sends exactly these two keys.
export const MAX_CHAT_MESSAGES = 40;

export function chatRequestBody<M>(messages: M[], ticker: string): { messages: M[]; ticker: string } {
  return { messages: messages.slice(-MAX_CHAT_MESSAGES), ticker };
}

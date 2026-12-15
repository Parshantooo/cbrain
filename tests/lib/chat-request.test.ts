import { ChatBody } from '@/lib/harness/agent';
import { chatRequestBody } from '@/lib/chat-request';

// Regression: the v7 client's default body ({ id, messages, trigger, messageId, ticker }) got 400.
const ui = (id: string, role: 'user' | 'assistant', text: string) =>
  ({ id, role, parts: [{ type: 'step-start' }, { type: 'text', text, state: 'done' }], metadata: undefined });

test('the default v7 transport body is rejected by the strict server schema', () => {
  expect(() => ChatBody.parse({ id: 'chat1', messages: [ui('m1', 'user', 'hi')], trigger: 'submit-message', messageId: undefined, ticker: 'AAPL' })).toThrow();
});
test('the body the Chat component sends passes the server schema', () => {
  const body = chatRequestBody([ui('m1', 'user', 'How have margins moved?'), ui('m2', 'assistant', 'Desk memory ...'), ui('m3', 'user', 'And FCF?')], 'AAPL');
  expect(Object.keys(body)).toEqual(['messages', 'ticker']);
  expect(ChatBody.parse(body).messages).toHaveLength(3);
});
test('long chats send only the last 40 messages', () => {
  const many = Array.from({ length: 45 }, (_, i) => ui(`m${i}`, i % 2 ? 'assistant' : 'user', 'x'));
  expect(ChatBody.parse(chatRequestBody(many, 'aapl')).messages).toHaveLength(40);
});

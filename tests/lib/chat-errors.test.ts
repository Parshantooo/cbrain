import { chatErrorMessage } from '@/lib/chat-errors';
test('chat errors explain a rate limit without provider details', () => {
  const m = chatErrorMessage(new Error('Failed after 3 attempts. Last error: You exceeded your current quota, key=abc'));
  expect(m).toMatch(/rate-limited/);
  expect(m).not.toMatch(/abc|key=/);
  expect(chatErrorMessage(new Error('503 Service Unavailable'))).toMatch(/busy/);
  expect(chatErrorMessage(new Error('boom'))).toBe('The answer could not be completed. Try again.');
});

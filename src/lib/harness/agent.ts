import { tool, type Tool } from 'ai';
import { z } from 'zod';
import { memory, type Memory } from './memory';
import { normalizeTicker } from '../tickers';
import type { Analyst, RecallResult } from './types';
import { memoryForModel, marketForModel } from './untrusted';

const ChatMessage = z.looseObject({   // UIMessage can carry metadata, so extra keys are allowed here
  id: z.string().min(1).max(200),
  role: z.enum(['user', 'assistant']),   // the client must not send system messages
  parts: z.array(z.unknown()).max(200),
});

export const ChatBody = z.strictObject({
  messages: z.array(ChatMessage).min(1).max(40),
  ticker: z
    .string()
    .max(20)
    .transform((t, ctx) => {
      const n = normalizeTicker(t);
      if (!n) {
        ctx.addIssue({ code: 'custom', message: 'Invalid ticker.' });
        return z.NEVER;
      }
      return n;
    }),
});

export function buildTools(
  user: Analyst,
  ticker: string,
  marketTools: Record<string, unknown>,
  mem: Pick<Memory, 'recallFirmMemory'> = memory,
): Record<string, Tool> {
  // Market tool results reach the model fenced as untrusted data (prompt-injection defense).
  const market: Record<string, Tool> = {};
  for (const [name, t] of Object.entries(marketTools as Record<string, Tool>)) {
    market[name] = { ...t, toModelOutput: ({ output }: { output: unknown }) => ({ type: 'text' as const, value: marketForModel(name, output) }) } as Tool;
  }
  return {
    ...market,
    // Added last, so a market tool with the same name cannot replace it. No dataset parameter (FR-MEM-3).
    recall_firm_memory: tool({
      description: `Recall ${user.firm.name} desk notes and flags, and public financial snapshots, for ${ticker}.`,
      inputSchema: z.object({ question: z.string().min(3).max(500) }),
      execute: async ({ question }) => mem.recallFirmMemory(user, question, ticker),
      // The UI gets the structured RecallResult; the model gets each item fenced as untrusted data.
      toModelOutput: ({ output }) => ({ type: 'text', value: memoryForModel(output as RecallResult) }),
    }),
  };
}

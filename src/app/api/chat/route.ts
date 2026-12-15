import { streamText, convertToModelMessages, isStepCount, toUIMessageStream, createUIMessageStreamResponse, type UIMessage } from 'ai';
import { google } from '@ai-sdk/google';
import { assertSameOrigin, requireUserFromRequest } from '@/lib/auth';
import { toErrorResponse } from '@/lib/http';
import { env } from '@/lib/env';
import { ChatBody, buildTools } from '@/lib/harness/agent';
import { openMarketData } from '@/lib/harness/market';
import { systemPrompt } from '@/lib/harness/prompts';
import { chatErrorMessage } from '@/lib/chat-errors';

export const runtime = 'nodejs';

export const maxDuration = 120;

export async function POST(req: Request) {
  let closeMarket: () => Promise<void> = async () => {};
  try {
    assertSameOrigin(req);
    const user = await requireUserFromRequest(req);
    const { messages, ticker } = ChatBody.parse(await req.json());

    const market = await openMarketData();
    if (market.available) closeMarket = market.close;
    else console.info('[market] unavailable:', market.reason);

    const tools = buildTools(user, ticker, market.available ? market.tools : {});
    let closed = false;
    const close = async () => { if (!closed) { closed = true; await closeMarket(); } };

    const result = streamText({
      model: google(env().GEMINI_MODEL),
      instructions: systemPrompt(user, ticker, { marketDataAvailable: market.available }),
      messages: await convertToModelMessages(messages as unknown as UIMessage[], { tools, ignoreIncompleteToolCalls: true }),
      tools,
      // FR-CHAT-5: the harness forces the firm recall on the first step of every turn.
      prepareStep: ({ stepNumber }) =>
        stepNumber === 0 ? { toolChoice: { type: 'tool' as const, toolName: 'recall_firm_memory' } } : undefined,
      stopWhen: isStepCount(8),
      onEnd: () => close(),
      onError: ({ error }) => {
        console.error('[chat] stream error:', error instanceof Error ? error.message.slice(0, 200) : 'unknown');
        void close();
      },
      onAbort: () => close(),
    });

    return createUIMessageStreamResponse({
      stream: toUIMessageStream({
        stream: result.stream,
        tools,
        onError: (error) => chatErrorMessage(error),
      }),
    });
  } catch (err) {
    await closeMarket().catch(() => {});
    return toErrorResponse(err);
  }
}

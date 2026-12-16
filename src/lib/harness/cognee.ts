import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { env } from '../env';

export type McpToolClient = {
  callTool(
    p: { name: string; arguments: Record<string, unknown> },
    schema?: unknown,
    opts?: { timeout?: number },
  ): Promise<{ content: unknown; isError?: boolean }>;
};

export type CallCognee = (name: string, args: Record<string, unknown>, timeoutMs: number) => Promise<string>;

export class CogneeToolError extends Error {
  constructor(public tool: string, public detail: string) {
    super(`cognee ${tool}: ${detail}`);
    this.name = 'CogneeToolError';
  }
}

function textOf(content: unknown): string {
  if (!Array.isArray(content)) return '';
  return content
    .filter((c): c is { type: 'text'; text?: string } => !!c && typeof c === 'object' && (c as { type?: unknown }).type === 'text')
    .map((c) => c.text ?? '')
    .join('\n');
}

function scopeOf(args: Record<string, unknown>): string {
  const v = args.dataset_name ?? args.datasets;
  return typeof v === 'string' && v ? v : '-';
}

export function createCogneeCaller(connect: () => Promise<McpToolClient>): CallCognee {
  let conn: Promise<McpToolClient> | undefined;
  return async (name, args, timeoutMs) => {
    const maxAttempts = name === 'recall' ? 2 : 1; // never retry remember/improve: no duplicate records
    const started = Date.now();
    for (let attempt = 1; ; attempt++) {
      try {
        conn ??= connect();
        const client = await conn;
        const res = await client.callTool({ name, arguments: args }, undefined, { timeout: timeoutMs });
        const text = textOf(res.content);
        if (res.isError) throw new CogneeToolError(name, text.slice(0, 500));
        console.info('[cognee]', name, scopeOf(args), `${Date.now() - started}ms`);
        return text;
      } catch (err) {
        if (err instanceof CogneeToolError) {
          console.info('[cognee]', name, scopeOf(args), `${Date.now() - started}ms`, 'tool-error');
          throw err;
        }
        conn = undefined; // transport error: reconnect on the next call (NFR-12)
        if (attempt >= maxAttempts) {
          console.info('[cognee]', name, scopeOf(args), `${Date.now() - started}ms`, 'transport-error');
          throw err;
        }
      }
    }
  };
}

type G = { __cogneeCaller?: CallCognee; __cogneeClient?: Promise<Client> };
const g = globalThis as unknown as G;

async function connectDefault(): Promise<Client> {
  const client = new Client({ name: 'cbrain-harness', version: '0.1.0' });
  const token = env().COGNEE_MCP_TOKEN;
  await client.connect(new StreamableHTTPClientTransport(new URL(env().COGNEE_MCP_URL),
    token ? { requestInit: { headers: { 'x-cbrain-token': token } } } : undefined));
  g.__cogneeClient = Promise.resolve(client);
  return client;
}

export const callCognee: CallCognee = (name, args, timeoutMs) => {
  g.__cogneeCaller ??= createCogneeCaller(async () => {
    try {
      const old = await g.__cogneeClient;
      await old?.close();
    } catch {
      /* ignore close errors on a dead connection */
    }
    return connectDefault() as unknown as Promise<McpToolClient>;
  });
  return g.__cogneeCaller(name, args, timeoutMs);
};

export async function listCogneeTools(): Promise<Array<{ name: string; inputSchema: unknown }>> {
  for (let attempt = 1; ; attempt++) {
    try {
      const client = await (g.__cogneeClient ??= connectDefault());
      const res = await client.listTools(undefined, { timeout: 15_000 });
      return res.tools.map((t) => ({ name: t.name, inputSchema: t.inputSchema }));
    } catch (err) {
      g.__cogneeClient = undefined;
      if (attempt >= 2) throw err;
    }
  }
}

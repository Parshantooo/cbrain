import { z } from 'zod';

const bool = (def: boolean) =>
  z
    .enum(['true', 'false', '1', '0', ''])
    .optional()
    .transform((v) => (v === undefined || v === '' ? def : v === 'true' || v === '1'));

const optionalString = z
  .string()
  .optional()
  .transform((v) => (v === undefined || v.trim() === '' ? undefined : v.trim()));

const EnvSchema = z.object({
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must be 32 characters or more'),
  DATABASE_PATH: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-3.8-flash'),
  COGNEE_MCP_URL: z.string().url().default('http://localhost:8000/mcp'),
  COGNEE_MCP_TOKEN: optionalString,   // set when Cognee sits behind the token proxy (Vercel deploy)
  VERCEL: optionalString,
  FMP_MCP_URL: z.string().url().default('https://financialmodelingprep.com/mcp'),
  FMP_API_KEY: optionalString,
  MARKET_DATA: z.enum(['fmp', 'edgar']).default('fmp'),
  EDGAR_MCP_URL: z.string().url().default('http://localhost:8100/mcp'),
  COGNEE_USE_NODE_SET: bool(true),
  // Defaults from the Task 2.4 smoke probe: CHUNKS returns the record text with its headers.
  COGNEE_RECALL_ONLY_CONTEXT: bool(false),
  COGNEE_RECALL_SEARCH_TYPE: z
    .string()
    .optional()
    .transform((v) => (v === undefined ? 'CHUNKS' : v.trim() === '' ? undefined : v.trim())),
});

export type Env = Omit<z.infer<typeof EnvSchema>, 'DATABASE_PATH'> & { DATABASE_PATH: string };

export function parseEnv(source: Record<string, string | undefined>): Env {
  const r = EnvSchema.safeParse(source);
  if (!r.success) {
    // Name the keys only. Never echo a value.
    const keys = [...new Set(r.error.issues.map((i) => i.path.join('.')))].join(', ');
    throw new Error(`Invalid environment: ${keys}`);
  }
  // On Vercel only /tmp is writable; the demo database is rebuilt there on each cold start.
  return { ...r.data, DATABASE_PATH: r.data.DATABASE_PATH ?? (r.data.VERCEL ? '/tmp/cbrain.sqlite' : './db/cbrain.sqlite') };
}

let cached: Env | undefined;
export function env(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}

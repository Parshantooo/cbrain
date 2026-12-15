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
  DATABASE_PATH: z.string().default('./db/cbrain.sqlite'),
  GEMINI_MODEL: z.string().default('gemini-3.8-flash'),
  COGNEE_MCP_URL: z.string().url().default('http://localhost:8000/mcp'),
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

export type Env = z.infer<typeof EnvSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const r = EnvSchema.safeParse(source);
  if (!r.success) {
    // Name the keys only. Never echo a value.
    const keys = [...new Set(r.error.issues.map((i) => i.path.join('.')))].join(', ');
    throw new Error(`Invalid environment: ${keys}`);
  }
  return r.data;
}

let cached: Env | undefined;
export function env(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}

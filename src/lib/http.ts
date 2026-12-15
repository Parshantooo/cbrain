import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'HttpError';
  }
}

export function toErrorResponse(err: unknown): Response {
  if (err instanceof ZodError) return Response.json({ error: 'Invalid request.' }, { status: 400 });
  if (err instanceof SyntaxError) return Response.json({ error: 'Invalid request.' }, { status: 400 });
  if (err instanceof HttpError) return Response.json({ error: err.message }, { status: err.status });
  console.error('[api] unhandled error:', err instanceof Error ? err.message : String(err));
  return Response.json({ error: 'Internal error.' }, { status: 500 });
}

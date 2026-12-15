// Tell the analyst why an answer failed without leaking provider details.
export function chatErrorMessage(error: unknown): string {
  const text = error instanceof Error ? `${error.message} ${String((error as { cause?: unknown }).cause ?? '')}` : String(error);
  if (/quota|rate.?limit|429|RESOURCE_EXHAUSTED/i.test(text)) {
    return 'The AI model is rate-limited right now (free-tier quota). Wait about a minute and try again.';
  }
  if (/503|unavailable|overloaded/i.test(text)) return 'The AI model is busy right now. Try again in a few seconds.';
  return 'The answer could not be completed. Try again.';
}

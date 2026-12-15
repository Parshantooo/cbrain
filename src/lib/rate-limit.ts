export function createRateLimiter(o: { limit: number; windowMs: number; now?: () => number }) {
  const now = o.now ?? Date.now;
  const hits = new Map<string, { start: number; count: number }>();
  return {
    hit(key: string): boolean {
      const t = now();
      const e = hits.get(key);
      if (!e || t - e.start > o.windowMs) {
        hits.set(key, { start: t, count: 1 });
        if (hits.size > 10_000) for (const [k, v] of hits) if (t - v.start > o.windowMs) hits.delete(k);
        return true;
      }
      e.count++;
      return e.count <= o.limit;
    },
  };
}

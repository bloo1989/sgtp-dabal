import "server-only";

interface Attempt {
  count: number;
  firstAt: number;
  blockedUntil?: number;
}

const attempts = new Map<string, Attempt>();

const MAX_ATTEMPTS = 8;
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const BLOCK_MS = 15 * 60 * 1000; // 15 minutes de blocage

/** Anti-bruteforce en mémoire, par adresse IP. */
export function checkRateLimit(key: string): { allowed: boolean; retryAfterMin?: number; remaining: number } {
  const now = Date.now();
  const entry = attempts.get(key);

  if (entry?.blockedUntil && entry.blockedUntil > now) {
    return { allowed: false, retryAfterMin: Math.ceil((entry.blockedUntil - now) / 60_000), remaining: 0 };
  }
  if (!entry || now - entry.firstAt > WINDOW_MS) {
    attempts.set(key, { count: 0, firstAt: now });
    return { allowed: true, remaining: MAX_ATTEMPTS };
  }
  if (entry.count >= MAX_ATTEMPTS) {
    entry.blockedUntil = now + BLOCK_MS;
    return { allowed: false, retryAfterMin: 15, remaining: 0 };
  }
  return { allowed: true, remaining: MAX_ATTEMPTS - entry.count };
}

export function registerFailure(key: string): void {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now - entry.firstAt > WINDOW_MS) {
    attempts.set(key, { count: 1, firstAt: now });
    return;
  }
  entry.count += 1;
}

export function clearFailures(key: string): void {
  attempts.delete(key);
}

import "server-only";

type StaleCacheOptions<Key, Value> = {
  // How long a value is served without asking the source again.
  freshMs: number;
  // How long an old value may still be served when the source fails.
  staleMs: number;
  // How long to leave the source alone after it fails.
  retryMs: number;
  load: (key: Key) => Promise<Value>;
};

type Entry<Value> = {
  current?: { value: Value; loadedAt: number };
  failure?: { error: unknown; retryAt: number };
  pending?: Promise<Value>;
};

// Keeps values in this server instance. Meant for a small, fixed set of keys:
// entries are never evicted.
export function createStaleCache<Key, Value>({
  freshMs,
  staleMs,
  retryMs,
  load,
}: StaleCacheOptions<Key, Value>): (key: Key) => Promise<Value> {
  const entries = new Map<Key, Entry<Value>>();

  function fallback(entry: Entry<Value>, error: unknown): Value {
    if (entry.current && Date.now() - entry.current.loadedAt < staleMs) {
      return entry.current.value;
    }
    throw error;
  }

  async function refresh(key: Key, entry: Entry<Value>): Promise<Value> {
    try {
      const value = await load(key);
      entry.current = { value, loadedAt: Date.now() };
      entry.failure = undefined;
      return value;
    } catch (error) {
      entry.failure = { error, retryAt: Date.now() + retryMs };
      return fallback(entry, error);
    } finally {
      entry.pending = undefined;
    }
  }

  return async (key) => {
    const entry = entries.get(key) ?? {};
    entries.set(key, entry);

    if (entry.current && Date.now() - entry.current.loadedAt < freshMs) {
      return entry.current.value;
    }
    if (entry.failure && Date.now() < entry.failure.retryAt) {
      return fallback(entry, entry.failure.error);
    }

    entry.pending ??= refresh(key, entry);
    return entry.pending;
  };
}

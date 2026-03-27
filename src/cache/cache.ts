export class Cache {
  private store = new Map<string, { data: unknown; timestamp: number }>();

  /**
   * Build a cache key from parts.
   * e.g. buildKey('pools', 42161, 'raydium') → "pools:42161:raydium"
   */
  static buildKey(...parts: (string | number)[]): string {
    return parts.map(String).join(':');
  }

  get<T = unknown>(key: string, bypass: boolean = false): T | null {
    if (bypass) return null;
    const entry = this.store.get(key);
    return entry ? (entry.data as T) : null;
  }

  set(key: string, data: unknown): void {
    this.store.set(key, { data, timestamp: Date.now() });
  }

  /**
   * Invalidate cache entries matching prefix patterns.
   * e.g. invalidate(['positions', 'balanceOf']) clears all keys starting with those.
   */
  invalidate(prefixes: string[]): void {
    for (const key of this.store.keys()) {
      if (prefixes.some(prefix => key.startsWith(prefix))) {
        this.store.delete(key);
      }
    }
  }

  clear(): void {
    this.store.clear();
  }
}

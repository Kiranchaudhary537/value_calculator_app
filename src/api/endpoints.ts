import { ApiClient } from './client';
import { Cache } from '../cache/cache';
import {
  Token, Pool, PoolDetails, Position, Chain, BuildTxRequest,
} from '../config/types';

export class ApiEndpoints {
  constructor(private client: ApiClient, private cache: Cache) {}

  // === Core Endpoints ===

  async getTokens(chainId: number, bypass: boolean = false): Promise<Record<string, Token>> {
    const key = Cache.buildKey('tokens', chainId);
    const cached = this.cache.get<Record<string, Token>>(key, bypass);
    if (cached) return cached;

    const data = await this.client.request<Record<string, Token>>(
      'core', 'GET', '/token/tokens', { chainId }
    );
    this.cache.set(key, data);
    return data;
  }

  async getBalanceOf(chainId: number, account: string, bypass: boolean = false): Promise<Record<string, Token>> {
    const key = Cache.buildKey('balanceOf', chainId, account);
    const cached = this.cache.get<Record<string, Token>>(key, bypass);
    if (cached) return cached;

    const data = await this.client.request<Record<string, Token>>(
      'core', 'GET', '/token/tokens', { chainId, account, source: '' }
    );
    this.cache.set(key, data);
    return data;
  }

  async getStables(chainId?: number, bypass: boolean = false): Promise<any> {
    const key = Cache.buildKey('stables', chainId || 'all');
    const cached = this.cache.get(key, bypass);
    if (cached) return cached;

    const params: Record<string, any> = {};
    if (chainId) params.chainId = chainId;

    const data = await this.client.request('core', 'GET', '/token/stables', params);
    this.cache.set(key, data);
    return data;
  }

  async getChains(bypass: boolean = false): Promise<Chain[]> {
    const key = Cache.buildKey('chains');
    const cached = this.cache.get<Chain[]>(key, bypass);
    if (cached) return cached;

    const data = await this.client.request<Chain[]>('core', 'GET', '/chains');
    this.cache.set(key, data);
    return data;
  }

  // === Zap Endpoints ===

  async getZapProviders(bypass: boolean = false): Promise<any> {
    const key = Cache.buildKey('zapProviders');
    const cached = this.cache.get(key, bypass);
    if (cached) return cached;

    const data = await this.client.request('zap', 'GET', '/config/providers');
    this.cache.set(key, data);
    return data;
  }

  async getZapChains(bypass: boolean = false): Promise<any> {
    const key = Cache.buildKey('zapChains');
    const cached = this.cache.get(key, bypass);
    if (cached) return cached;

    const data = await this.client.request('zap', 'GET', '/config/chains');
    this.cache.set(key, data);
    return data;
  }

  async getPools(
    provider: string, chainId: number,
    limit: number = 50, offset: number = 0,
    bypass: boolean = false
  ): Promise<{ pools: Pool[]; count?: number }> {
    const key = Cache.buildKey('pools', provider, chainId, limit, offset);
    const cached = this.cache.get<{ pools: Pool[]; count?: number }>(key, bypass);
    if (cached) return cached;

    const resp = await this.client.request<{ status: string; data: { pools: Pool[] } }>(
      'zap', 'GET', '/pools', { provider, chainId, limit, offset }
    );
    const data = resp.data || resp as any;
    this.cache.set(key, data);
    return data;
  }

  async getPoolDetails(
    provider: string, chainId: number, address: string,
    bypass: boolean = false
  ): Promise<PoolDetails> {
    const key = Cache.buildKey('poolDetails', provider, chainId, address);
    const cached = this.cache.get<PoolDetails>(key, bypass);
    if (cached) return cached;

    const resp = await this.client.request<{ status: string; data: PoolDetails }>(
      'zap', 'GET', '/pool/details', { provider, chainId, address }
    );
    const data = resp.data || resp as any;
    this.cache.set(key, data);
    return data;
  }

  async getPositions(
    provider: string, chainId: number, account: string,
    bypass: boolean = false
  ): Promise<{ positions: Position[]; count: number }> {
    const key = Cache.buildKey('positions', provider, chainId, account);
    const cached = this.cache.get<{ positions: Position[]; count: number }>(key, bypass);
    if (cached) return cached;

    const resp = await this.client.request<{ status: string; data: { positions: Position[]; count: number } }>(
      'zap', 'GET', '/user/positions', { provider, chainId, account }
    );
    const data = resp.data || resp as any;
    this.cache.set(key, data);
    return data;
  }

  async buildTx(body: BuildTxRequest): Promise<any> {
    // Never cached — always fresh
    return this.client.request('zap', 'POST', '/buildTx', undefined, body);
  }

  async getStatus(txnHash: string, chainId: number): Promise<any> {
    // Never cached
    return this.client.request('zap', 'GET', '/status', { txnHash, chainId });
  }

  /**
   * Invalidate user-specific caches (after tx execution)
   */
  invalidateUserData(): void {
    this.cache.invalidate(['balanceOf', 'positions']);
  }
}

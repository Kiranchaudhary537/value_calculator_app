import { ApiClient } from './client';
import { Cache } from '../cache/cache';
import {
  Token, Pool, PoolDetails, Position, Chain, BuildTxRequest,
  ZapApiResponse, PoolsResponse, PositionsResponse,
  BuildTxResponse, StatusResponse, ProviderInfo,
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

  async getStables(chainId?: number, bypass: boolean = false): Promise<Record<string, Record<string, Token>>> {
    const key = Cache.buildKey('stables', chainId || 'all');
    const cached = this.cache.get<Record<string, Record<string, Token>>>(key, bypass);
    if (cached) return cached;

    const params: Record<string, number> = {};
    if (chainId) params.chainId = chainId;

    const data = await this.client.request<Record<string, Record<string, Token>>>('core', 'GET', '/token/stables', params);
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

  async getZapProviders(bypass: boolean = false): Promise<ProviderInfo[] | ZapApiResponse<ProviderInfo[]>> {
    const key = Cache.buildKey('zapProviders');
    const cached = this.cache.get<ProviderInfo[] | ZapApiResponse<ProviderInfo[]>>(key, bypass);
    if (cached) return cached;

    const data = await this.client.request<ProviderInfo[] | ZapApiResponse<ProviderInfo[]>>('zap', 'GET', '/config/providers');
    this.cache.set(key, data);
    return data;
  }

  async getZapChains(bypass: boolean = false): Promise<Chain[]> {
    const key = Cache.buildKey('zapChains');
    const cached = this.cache.get<Chain[]>(key, bypass);
    if (cached) return cached;

    const data = await this.client.request<Chain[]>('zap', 'GET', '/config/chains');
    this.cache.set(key, data);
    return data;
  }

  async getPools(
    provider: string, chainId: number,
    limit: number = 50, offset: number = 0,
    bypass: boolean = false
  ): Promise<PoolsResponse> {
    const key = Cache.buildKey('pools', provider, chainId, limit, offset);
    const cached = this.cache.get<PoolsResponse>(key, bypass);
    if (cached) return cached;

    const resp = await this.client.request<ZapApiResponse<PoolsResponse>>(
      'zap', 'GET', '/pools', { provider, chainId, limit, offset }
    );
    const data = this.unwrapZapResponse<PoolsResponse>(resp);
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

    const resp = await this.client.request<ZapApiResponse<PoolDetails>>(
      'zap', 'GET', '/pool/details', { provider, chainId, address }
    );
    const data = this.unwrapZapResponse<PoolDetails>(resp);
    this.cache.set(key, data);
    return data;
  }

  async getPositions(
    provider: string, chainId: number, account: string,
    bypass: boolean = false
  ): Promise<PositionsResponse> {
    const key = Cache.buildKey('positions', provider, chainId, account);
    const cached = this.cache.get<PositionsResponse>(key, bypass);
    if (cached) return cached;

    const resp = await this.client.request<ZapApiResponse<PositionsResponse>>(
      'zap', 'GET', '/user/positions', { provider, chainId, account }
    );
    const data = this.unwrapZapResponse<PositionsResponse>(resp);
    this.cache.set(key, data);
    return data;
  }

  async buildTx(body: BuildTxRequest): Promise<BuildTxResponse> {
    return this.client.request<BuildTxResponse>('zap', 'POST', '/buildTx', undefined, body as unknown as Record<string, unknown>);
  }

  async getStatus(txnHash: string, chainId: number): Promise<StatusResponse> {
    return this.client.request<StatusResponse>('zap', 'GET', '/status', { txnHash, chainId });
  }

  invalidateUserData(): void {
    this.cache.invalidate(['balanceOf', 'positions']);
  }

  private unwrapZapResponse<T>(resp: ZapApiResponse<T> | T): T {
    if (resp && typeof resp === 'object' && 'data' in resp && 'status' in resp) {
      return (resp as ZapApiResponse<T>).data;
    }
    return resp as T;
  }
}

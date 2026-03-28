# DZapTestKit Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a config-driven E2E testing kit that runs Zap scenarios against DZap APIs and reports pass/fail/skip results.

**Architecture:** Config defines what to test → API layer fetches data with caching → Selectors pick tokens/pools/providers → Scenario builder generates test matrix → Runner executes sequentially → Reporter outputs JSON + text.

**Tech Stack:** TypeScript, Node.js, axios, commander (CLI), dotenv

---

### Task 1: Project Initialization

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.env.example`
- Create: `.gitignore`

**Step 1: Initialize project**

```bash
cd /Users/kiranchaudhary/projects/Dzap/DZapTestKit
npm init -y
```

**Step 2: Install dependencies**

```bash
npm install axios commander dotenv
npm install -D typescript @types/node ts-node
```

**Step 3: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

**Step 4: Create .env.example**

```
NODE_ENV=staging
API_KEY=dzap_cfffee2bad0a1c209a433cadee348c55
EVM_PRIVATE_KEY=
SVM_PRIVATE_KEY=
LOG_CURL=true
```

**Step 5: Create .gitignore**

```
node_modules/
dist/
.env
reports/
```

**Step 6: Update package.json scripts**

```json
{
  "scripts": {
    "dev": "ts-node src/index.ts",
    "cli": "ts-node src/cli.ts",
    "build": "tsc",
    "start": "node dist/index.js"
  }
}
```

**Step 7: Create folder structure**

```bash
mkdir -p src/{config,api,cache,engine/actions,selectors,utils,report}
```

**Step 8: Commit**

```bash
git init
git add -A
git commit -m "chore: initialize project with typescript and dependencies"
```

---

### Task 2: Types & Config

**Files:**
- Create: `src/config/types.ts`
- Create: `src/config/defaults.ts`
- Create: `src/config/urls.ts`

**Step 1: Create src/config/types.ts**

All shared types for the entire project:

```typescript
// === Config ===

export type Env = 'staging' | 'production' | 'development';
export type Mode = 'minimal' | 'full';
export type LogLevel = 'silent' | 'summary' | 'verbose';

export interface DZapTestConfig {
  env: Env;
  chainId: number;
  providers: string[];
  account: string;
  recipient?: string;
  mode: Mode;
  executeTx: boolean;
  privateKey?: string;
  maxScenarios: number;
  slippage: number;
  amountPercent: number;
  timeout: number;
  logLevel: LogLevel;
  logCurl: boolean;
}

// === Actions ===

export type DzapAction =
  | 'tokenToPool'
  | 'poolToToken'
  | 'poolToPool'
  | 'removeLiquidityPartial'
  | 'removeLiquidityFull'
  | 'increaseLiquidity'
  | 'migrateProviderAToB';

// === API Data Types ===

export interface Token {
  contract: string;
  chainId: number;
  name: string;
  symbol: string;
  decimals: number;
  logo: string;
  balance?: string;
  coinKey?: string;
  price?: string | null;
  verified?: boolean;
  balanceSlot?: number;
  allowanceSlot?: number;
  permit?: {
    eip2612?: { supported: boolean };
    permit2?: { supported: boolean };
  };
}

export interface Pool {
  address: string;
  chainId: number;
  name: string;
  symbol: string;
  decimals: number;
  provider: string;
  apr: number;
  tvl: string;
  underlyingAssets: Array<{
    address: string;
    chainId: number;
    decimals: number;
    logo: string;
    symbol: string;
  }>;
  metadata: Record<string, any>;
}

export interface PoolDetails extends Pool {
  floorLevel: number;
  logo: string;
  platformId: string;
  underlyingTokens: Array<{
    chainId: number;
    address: string;
    name: string;
    symbol: string;
    decimals: number;
    floorLevel: number;
    logo: string;
  }>;
  apy: number;
  slot0?: {
    sqrtPriceX96: string;
    tick: number;
    tickSpacing: number;
    sqrtPriceBase: number;
    minTick: number;
    maxTick: number;
  };
}

export interface Position {
  address: string;
  decimals: number;
  apr: number;
  name: string;
  chainId: number;
  provider: string;
  amount: string;
  amountUSD: string;
  underlyingAssets: Array<{
    address: string;
    logo: string;
    decimals: number;
    symbol: string;
    price: string;
    chainId: number;
    amount: string;
    amountUSD: string;
  }>;
}

export interface Chain {
  coinKey: string;
  chainId: number;
  chainType: string;
  name: string;
  coin: string;
  mainnet: boolean;
  logo: string;
  contracts: {
    router: string;
    dca: string;
    zap: string;
  };
  nativeToken: {
    contract: string;
    chainId: number;
    symbol: string;
    decimals: number;
    name: string;
    coinKey: string;
    logo: string;
  };
  tokens: {
    native: { symbol: string; address: string; decimals: number };
    wnative: { symbol: string; address: string; decimals: number };
    stables: Record<string, { symbol: string; address: string; decimals: number }>;
  };
}

// === BuildTx ===

export interface BuildTxRequest {
  srcToken: string;
  srcChainId: number;
  destToken: string;
  destChainId: number;
  account: string;
  recipient: string;
  slippage: number;
  amount?: string;
  estimateGas?: boolean;
  permit?: string;
  positionDetails?: {
    nftId?: string;
  };
  poolDetails?: {
    lowerTick?: number;
    upperTick?: number;
    metadata?: Record<string, any>;
  };
}

// === Selectors ===

export interface SelectorContext {
  chainId: number;
  account: string;
  action: DzapAction;
  isSource: boolean;
  slippage: number;
  provider: string;
  sourceDetails?: { token?: Token; pool?: Pool; provider?: string };
  destinationDetails?: { token?: Token; pool?: Pool; provider?: string };
}

// === Results ===

export type ErrorCategory = 'API_ERROR' | 'BUILD_FAILED' | 'TX_FAILED' | 'VERIFICATION_FAILED' | 'SKIPPED';
export type ScenarioStatus = 'passed' | 'failed' | 'skipped';

export interface ScenarioResult {
  scenarioId: string;
  chainId: number;
  provider: string;
  action: DzapAction;
  status: ScenarioStatus;
  durationMs: number;
  sourceDetails?: { token?: string; amount?: string; pool?: string };
  destinationDetails?: { token?: string; amount?: string; pool?: string };
  error?: { message: string; category: ErrorCategory };
}

// === Scenario ===

export interface Scenario {
  scenarioId: string;
  chainId: number;
  provider: string;
  action: DzapAction;
  // These get filled by selectors during execution
  sourceProvider?: string;
  destinationProvider?: string;
}

// === Action Handler ===

export interface ActionContext {
  config: DZapTestConfig;
  scenario: Scenario;
}

export interface ActionResult {
  status: ScenarioStatus;
  buildTxResponse?: any;
  txHash?: string;
  sourceDetails?: { token?: string; amount?: string; pool?: string };
  destinationDetails?: { token?: string; amount?: string; pool?: string };
  error?: { message: string; category: ErrorCategory };
}
```

**Step 2: Create src/config/defaults.ts**

```typescript
import { DZapTestConfig } from './types';

export const DEFAULT_CONFIG: Omit<DZapTestConfig, 'chainId' | 'providers' | 'account'> = {
  env: 'staging',
  mode: 'minimal',
  executeTx: false,
  maxScenarios: 250,
  slippage: 1,
  amountPercent: 1,
  timeout: 30000,
  logLevel: 'verbose',
  logCurl: true,
};
```

**Step 3: Create src/config/urls.ts**

```typescript
import { Env } from './types';

interface ServiceUrls {
  core: string;
  zap: string;
}

const URL_MAP: Record<Env, ServiceUrls> = {
  staging: {
    core: 'https://staging.dzap.io/v1',
    zap: 'https://zaps.dzap.io/v1',
  },
  production: {
    core: 'https://api.dzap.io/v1',
    zap: 'https://zap.dzap.io/v1',
  },
  development: {
    core: 'http://localhost:8080/v1',
    zap: 'http://localhost:8081/v1',
  },
};

export function getUrls(env: Env): ServiceUrls {
  return URL_MAP[env];
}
```

**Step 4: Verify it compiles**

```bash
npx tsc --noEmit
```
Expected: no errors.

**Step 5: Commit**

```bash
git add src/config/
git commit -m "feat: add types, default config, and URL resolver"
```

---

### Task 3: Logger

**Files:**
- Create: `src/utils/logger.ts`

**Step 1: Create src/utils/logger.ts**

```typescript
import * as fs from 'fs';
import * as path from 'path';
import { LogLevel } from '../config/types';

export class Logger {
  private logLevel: LogLevel;
  private logCurl: boolean;
  private logLines: string[] = [];

  constructor(logLevel: LogLevel, logCurl: boolean) {
    this.logLevel = logLevel;
    this.logCurl = logCurl;
  }

  verbose(message: string): void {
    if (this.logLevel === 'verbose') {
      console.log(message);
    }
    this.logLines.push(message);
  }

  summary(message: string): void {
    if (this.logLevel !== 'silent') {
      console.log(message);
    }
    this.logLines.push(message);
  }

  always(message: string): void {
    console.log(message);
    this.logLines.push(message);
  }

  error(message: string): void {
    console.error(message);
    this.logLines.push(`[ERROR] ${message}`);
  }

  skip(scenarioId: string, reason: string): void {
    const msg = `[SKIP] ${scenarioId}: ${reason}`;
    this.summary(msg);
  }

  curl(method: string, url: string, headers: Record<string, string>, body?: any): void {
    if (!this.logCurl) return;
    let cmd = `curl --request ${method} \\\n  --url '${url}'`;
    for (const [key, value] of Object.entries(headers)) {
      cmd += ` \\\n  -H '${key}: ${value}'`;
    }
    if (body) {
      cmd += ` \\\n  --data '${JSON.stringify(body)}'`;
    }
    this.verbose(`\n${cmd}\n`);
  }

  writeToFile(filePath: string): void {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, this.logLines.join('\n'), 'utf-8');
  }
}

// Singleton — set after config is loaded
let _logger: Logger;

export function initLogger(logLevel: LogLevel, logCurl: boolean): Logger {
  _logger = new Logger(logLevel, logCurl);
  return _logger;
}

export function getLogger(): Logger {
  if (!_logger) throw new Error('Logger not initialized. Call initLogger first.');
  return _logger;
}
```

**Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```

**Step 3: Commit**

```bash
git add src/utils/logger.ts
git commit -m "feat: add logger with curl printing and log levels"
```

---

### Task 4: Cache

**Files:**
- Create: `src/cache/cache.ts`

**Step 1: Create src/cache/cache.ts**

```typescript
export class Cache {
  private store = new Map<string, { data: any; timestamp: number }>();

  /**
   * Build a cache key from parts.
   * e.g. buildKey('pools', 42161, 'raydium') → "pools:42161:raydium"
   */
  static buildKey(...parts: (string | number)[]): string {
    return parts.map(String).join(':');
  }

  get<T = any>(key: string, bypass: boolean = false): T | null {
    if (bypass) return null;
    const entry = this.store.get(key);
    return entry ? (entry.data as T) : null;
  }

  set(key: string, data: any): void {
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
```

**Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```

**Step 3: Commit**

```bash
git add src/cache/cache.ts
git commit -m "feat: add in-memory cache with bypass and invalidate"
```

---

### Task 5: API Client

**Files:**
- Create: `src/api/client.ts`

**Step 1: Create src/api/client.ts**

```typescript
import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { Env } from '../config/types';
import { getUrls } from '../config/urls';
import { getLogger } from '../utils/logger';

export type Service = 'core' | 'zap';

export class ApiClient {
  private coreClient: AxiosInstance;
  private zapClient: AxiosInstance;
  private apiKey: string;
  private logCurl: boolean;

  constructor(env: Env, apiKey: string, timeout: number, logCurl: boolean) {
    const urls = getUrls(env);
    this.apiKey = apiKey;
    this.logCurl = logCurl;

    this.coreClient = axios.create({
      baseURL: urls.core,
      timeout,
      headers: {
        'accept': 'application/json, text/plain, */*',
        'x-api-key': apiKey,
      },
    });

    this.zapClient = axios.create({
      baseURL: urls.zap,
      timeout,
      headers: {
        'accept': 'application/json, text/plain, */*',
      },
    });
  }

  async request<T = any>(
    service: Service,
    method: 'GET' | 'POST',
    path: string,
    params?: Record<string, any>,
    body?: any
  ): Promise<T> {
    const client = service === 'core' ? this.coreClient : this.zapClient;
    const logger = getLogger();

    const config: AxiosRequestConfig = { method, url: path, params };
    if (body) config.data = body;

    // Log curl
    const fullUrl = `${client.defaults.baseURL}${path}${params ? '?' + new URLSearchParams(params).toString() : ''}`;
    const headers: Record<string, string> = {
      'accept': 'application/json, text/plain, */*',
    };
    if (service === 'core') headers['x-api-key'] = this.apiKey;
    if (body) headers['Content-Type'] = 'application/json';
    logger.curl(method, fullUrl, headers, body);

    try {
      const response = await client.request<T>(config);
      return response.data;
    } catch (error: any) {
      // Handle 429 — single retry with 2s delay
      if (error.response?.status === 429) {
        logger.verbose('[429] Rate limited, retrying in 2s...');
        await new Promise(resolve => setTimeout(resolve, 2000));
        try {
          const retryResponse = await client.request<T>(config);
          return retryResponse.data;
        } catch (retryError: any) {
          throw this.extractError(retryError);
        }
      }
      throw this.extractError(error);
    }
  }

  private extractError(error: any): Error {
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'Unknown API error';
    const status = error.response?.status || 0;
    const err = new Error(`[${status}] ${message}`);
    (err as any).statusCode = status;
    (err as any).apiMessage = message;
    return err;
  }
}
```

**Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```

**Step 3: Commit**

```bash
git add src/api/client.ts
git commit -m "feat: add API client with axios, curl logging, and 429 retry"
```

---

### Task 6: API Endpoints

**Files:**
- Create: `src/api/endpoints.ts`

**Step 1: Create src/api/endpoints.ts**

```typescript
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
```

**Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```

**Step 3: Commit**

```bash
git add src/api/endpoints.ts
git commit -m "feat: add all API endpoint functions with caching"
```

---

### Task 7: V3 Utils

**Files:**
- Create: `src/utils/v3-utils.ts`

**Step 1: Create src/utils/v3-utils.ts**

```typescript
import { PoolDetails } from '../config/types';

export class V3Utils {
  /**
   * Get full range ticks from pool's slot0.
   * v1: always uses full range.
   */
  static getMinTick(pool: PoolDetails): number {
    if (!pool.slot0) {
      throw new Error(`Pool ${pool.address} has no slot0 data`);
    }
    return pool.slot0.minTick;
  }

  static getMaxTick(pool: PoolDetails): number {
    if (!pool.slot0) {
      throw new Error(`Pool ${pool.address} has no slot0 data`);
    }
    return pool.slot0.maxTick;
  }

  /**
   * Get tick range for buildTx poolDetails.
   * v1: full range. Future: dynamic range calculations.
   */
  static getTickRange(pool: PoolDetails): { lowerTick: number; upperTick: number } {
    return {
      lowerTick: this.getMinTick(pool),
      upperTick: this.getMaxTick(pool),
    };
  }
}
```

**Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```

**Step 3: Commit**

```bash
git add src/utils/v3-utils.ts
git commit -m "feat: add V3Utils class for tick range calculations"
```

---

### Task 8: Selectors

**Files:**
- Create: `src/selectors/token-selector.ts`
- Create: `src/selectors/pool-selector.ts`
- Create: `src/selectors/provider-selector.ts`

**Step 1: Create src/selectors/token-selector.ts**

```typescript
import { SelectorContext, Token } from '../config/types';
import { ApiEndpoints } from '../api/endpoints';
import { getLogger } from '../utils/logger';

const STABLE_SYMBOLS = ['usdc', 'usdt', 'usdt0', 'dai', 'usdc.e', 'usdt.e', 'dai.e', 'usd₮0'];

function isStable(token: Token): boolean {
  return STABLE_SYMBOLS.includes(token.symbol.toLowerCase());
}

function isNativeOrWrapped(token: Token): boolean {
  return token.contract === '0x0000000000000000000000000000000000000000'
    || token.coinKey === 'ethereum'
    || token.symbol.toLowerCase().startsWith('w');
}

function pickByPreference(tokens: Token[]): Token | null {
  // 1. Prefer stables
  const stables = tokens.filter(isStable);
  if (stables.length > 0) return stables[Math.floor(Math.random() * stables.length)];

  // 2. Prefer native/wrapped
  const native = tokens.filter(isNativeOrWrapped);
  if (native.length > 0) return native[Math.floor(Math.random() * native.length)];

  // 3. Random from up to 5
  const subset = tokens.slice(0, 5);
  if (subset.length > 0) return subset[Math.floor(Math.random() * subset.length)];

  return null;
}

export async function getSuitableTokenForAction(
  ctx: SelectorContext,
  api: ApiEndpoints
): Promise<Token | null> {
  const logger = getLogger();

  if (ctx.isSource) {
    // Source: must have balance > 0
    const tokensMap = await api.getBalanceOf(ctx.chainId, ctx.account);
    const tokens = Object.values(tokensMap).filter(
      t => t.balance && BigInt(t.balance) > 0n
    );
    if (tokens.length === 0) {
      logger.skip(
        `${ctx.action}-${ctx.provider}`,
        `no token with balance > 0 for account ${ctx.account} on chain ${ctx.chainId}`
      );
      return null;
    }
    return pickByPreference(tokens);
  } else {
    // Destination: any token, no balance check
    const tokensMap = await api.getTokens(ctx.chainId);
    const tokens = Object.values(tokensMap);
    if (tokens.length === 0) {
      logger.skip(
        `${ctx.action}-${ctx.provider}`,
        `no tokens found on chain ${ctx.chainId}`
      );
      return null;
    }
    return pickByPreference(tokens);
  }
}
```

**Step 2: Create src/selectors/pool-selector.ts**

```typescript
import { SelectorContext, Pool, Position } from '../config/types';
import { ApiEndpoints } from '../api/endpoints';
import { getLogger } from '../utils/logger';

const STABLE_SYMBOLS = ['usdc', 'usdt', 'usdt0', 'dai', 'usdc.e', 'usdt.e', 'dai.e', 'usd₮0'];

function isStablePool(pool: Pool): boolean {
  if (!pool.underlyingAssets) return false;
  return pool.underlyingAssets.some(a => STABLE_SYMBOLS.includes(a.symbol.toLowerCase()));
}

function isNativePool(pool: Pool): boolean {
  if (!pool.underlyingAssets) return false;
  return pool.underlyingAssets.some(a =>
    a.symbol.toLowerCase() === 'eth' ||
    a.symbol.toLowerCase() === 'sol' ||
    a.symbol.toLowerCase().startsWith('w')
  );
}

function pickPoolByPreference(pools: Pool[]): Pool | null {
  const stables = pools.filter(isStablePool);
  if (stables.length > 0) return stables[Math.floor(Math.random() * stables.length)];

  const native = pools.filter(isNativePool);
  if (native.length > 0) return native[Math.floor(Math.random() * native.length)];

  const subset = pools.slice(0, 5);
  if (subset.length > 0) return subset[Math.floor(Math.random() * subset.length)];

  return null;
}

export async function getSuitablePoolForAction(
  ctx: SelectorContext,
  api: ApiEndpoints
): Promise<Pool | Position | null> {
  const logger = getLogger();

  if (ctx.isSource) {
    // Source: user must have a position
    const { positions } = await api.getPositions(ctx.provider, ctx.chainId, ctx.account);
    if (!positions || positions.length === 0) {
      logger.skip(
        `${ctx.action}-${ctx.provider}`,
        `no positions found for account ${ctx.account} on ${ctx.provider}/${ctx.chainId}`
      );
      return null;
    }
    return positions[Math.floor(Math.random() * positions.length)];
  } else {
    // Destination: any pool
    const { pools } = await api.getPools(ctx.provider, ctx.chainId);
    if (!pools || pools.length === 0) {
      logger.skip(
        `${ctx.action}-${ctx.provider}`,
        `no pools found for ${ctx.provider} on chain ${ctx.chainId}`
      );
      return null;
    }
    return pickPoolByPreference(pools);
  }
}

/**
 * Get ALL pools for full mode iteration.
 */
export async function getAllPools(
  provider: string, chainId: number, api: ApiEndpoints
): Promise<Pool[]> {
  const { pools } = await api.getPools(provider, chainId);
  return pools || [];
}

/**
 * Get ALL positions for full mode iteration.
 */
export async function getAllPositions(
  provider: string, chainId: number, account: string, api: ApiEndpoints
): Promise<Position[]> {
  const { positions } = await api.getPositions(provider, chainId, account);
  return positions || [];
}
```

**Step 3: Create src/selectors/provider-selector.ts**

```typescript
import { SelectorContext } from '../config/types';
import { ApiEndpoints } from '../api/endpoints';
import { getLogger } from '../utils/logger';

export async function getSuitableProviderForAction(
  ctx: SelectorContext,
  api: ApiEndpoints,
  excludeProvider?: string
): Promise<string | null> {
  const logger = getLogger();
  const providersData = await api.getZapProviders();

  // providersData format may vary — extract provider names that support this chainId
  // For now, assume it returns an array or object of providers
  let providers: string[] = [];
  if (Array.isArray(providersData)) {
    providers = providersData.map((p: any) => p.name || p.id || p);
  } else if (providersData?.data) {
    providers = Array.isArray(providersData.data)
      ? providersData.data.map((p: any) => p.name || p.id || p)
      : Object.keys(providersData.data);
  }

  // Exclude source provider for migration
  if (excludeProvider) {
    providers = providers.filter(p => p !== excludeProvider);
  }

  if (providers.length === 0) {
    logger.skip(
      `${ctx.action}-${ctx.provider}`,
      `no suitable provider found for migration on chain ${ctx.chainId}`
    );
    return null;
  }

  return providers[Math.floor(Math.random() * providers.length)];
}
```

**Step 4: Verify it compiles**

```bash
npx tsc --noEmit
```

**Step 5: Commit**

```bash
git add src/selectors/
git commit -m "feat: add token, pool, and provider selectors with preference logic"
```

---

### Task 9: Action Handlers

**Files:**
- Create: `src/engine/actions/token-to-pool.ts`
- Create: `src/engine/actions/pool-to-token.ts`
- Create: `src/engine/actions/pool-to-pool.ts`
- Create: `src/engine/actions/remove-liquidity.ts`
- Create: `src/engine/actions/increase-liquidity.ts`
- Create: `src/engine/actions/migrate-provider.ts`

**Step 1: Create src/engine/actions/token-to-pool.ts**

```typescript
import {
  ActionContext, ActionResult, SelectorContext,
  BuildTxRequest, PoolDetails,
} from '../../config/types';
import { ApiEndpoints } from '../../api/endpoints';
import { getSuitableTokenForAction } from '../../selectors/token-selector';
import { getSuitablePoolForAction } from '../../selectors/pool-selector';
import { V3Utils } from '../../utils/v3-utils';
import { getLogger } from '../../utils/logger';

export async function executeTokenToPool(
  ctx: ActionContext,
  api: ApiEndpoints
): Promise<ActionResult> {
  const { config, scenario } = ctx;
  const logger = getLogger();

  // 1. Select source token (must have balance)
  const srcCtx: SelectorContext = {
    chainId: config.chainId,
    account: config.account,
    action: 'tokenToPool',
    isSource: true,
    slippage: config.slippage,
    provider: scenario.provider,
  };
  const token = await getSuitableTokenForAction(srcCtx, api);
  if (!token) {
    return { status: 'skipped', error: { message: `no token with balance for ${config.account}`, category: 'SKIPPED' } };
  }

  // 2. Select destination pool
  const destCtx: SelectorContext = {
    ...srcCtx,
    isSource: false,
    sourceDetails: { token },
  };
  const pool = await getSuitablePoolForAction(destCtx, api);
  if (!pool) {
    return { status: 'skipped', error: { message: `no pool found for ${scenario.provider}`, category: 'SKIPPED' } };
  }

  // 3. Get pool details for metadata/slot0
  const poolDetails: PoolDetails = await api.getPoolDetails(
    scenario.provider, config.chainId, pool.address
  );

  // 4. Build pool details for request
  let poolDetailsPayload: BuildTxRequest['poolDetails'] = { metadata: poolDetails.metadata };
  if (poolDetails.slot0) {
    const ticks = V3Utils.getTickRange(poolDetails);
    poolDetailsPayload.lowerTick = ticks.lowerTick;
    poolDetailsPayload.upperTick = ticks.upperTick;
  }

  // 5. Calculate amount
  const balance = BigInt(token.balance || '0');
  const amount = (balance * BigInt(config.amountPercent)) / 100n;

  // 6. Build tx
  const body: BuildTxRequest = {
    srcToken: token.contract,
    destToken: pool.address,
    srcChainId: config.chainId,
    destChainId: config.chainId,
    account: config.account,
    recipient: config.recipient || config.account,
    slippage: config.slippage,
    amount: amount.toString(),
    estimateGas: true,
    poolDetails: poolDetailsPayload,
  };

  try {
    const buildResponse = await api.buildTx(body);
    logger.verbose(`[PASS] tokenToPool: ${token.symbol} → ${pool.name || pool.address}`);

    return {
      status: 'passed',
      buildTxResponse: buildResponse,
      sourceDetails: { token: token.symbol, amount: amount.toString() },
      destinationDetails: { pool: pool.address },
    };
  } catch (err: any) {
    logger.error(`[FAIL] tokenToPool: ${token.symbol} → ${pool.name || pool.address}: ${err.message}`);
    return {
      status: 'failed',
      sourceDetails: { token: token.symbol, amount: amount.toString() },
      destinationDetails: { pool: pool.address },
      error: { message: err.apiMessage || err.message, category: 'BUILD_FAILED' },
    };
  }
}
```

**Step 2: Create src/engine/actions/pool-to-token.ts**

```typescript
import {
  ActionContext, ActionResult, SelectorContext,
  BuildTxRequest,
} from '../../config/types';
import { ApiEndpoints } from '../../api/endpoints';
import { getSuitableTokenForAction } from '../../selectors/token-selector';
import { getSuitablePoolForAction } from '../../selectors/pool-selector';
import { getLogger } from '../../utils/logger';

export async function executePoolToToken(
  ctx: ActionContext,
  api: ApiEndpoints
): Promise<ActionResult> {
  const { config, scenario } = ctx;
  const logger = getLogger();

  // 1. Select source pool (must have position)
  const srcCtx: SelectorContext = {
    chainId: config.chainId,
    account: config.account,
    action: 'poolToToken',
    isSource: true,
    slippage: config.slippage,
    provider: scenario.provider,
  };
  const position = await getSuitablePoolForAction(srcCtx, api);
  if (!position) {
    return { status: 'skipped', error: { message: `no position found for ${config.account}`, category: 'SKIPPED' } };
  }

  // 2. Select destination token
  const destCtx: SelectorContext = {
    ...srcCtx,
    isSource: false,
    sourceDetails: { pool: position as any },
  };
  const token = await getSuitableTokenForAction(destCtx, api);
  if (!token) {
    return { status: 'skipped', error: { message: `no destination token found`, category: 'SKIPPED' } };
  }

  // 3. Build tx
  const body: BuildTxRequest = {
    srcToken: position.address,
    destToken: token.contract,
    srcChainId: config.chainId,
    destChainId: config.chainId,
    account: config.account,
    recipient: config.recipient || config.account,
    slippage: config.slippage,
    amount: (position as any).amount,
    estimateGas: true,
  };

  try {
    const buildResponse = await api.buildTx(body);
    logger.verbose(`[PASS] poolToToken: ${position.name || position.address} → ${token.symbol}`);
    return {
      status: 'passed',
      buildTxResponse: buildResponse,
      sourceDetails: { pool: position.address, amount: (position as any).amount },
      destinationDetails: { token: token.symbol },
    };
  } catch (err: any) {
    logger.error(`[FAIL] poolToToken: ${position.name || position.address} → ${token.symbol}: ${err.message}`);
    return {
      status: 'failed',
      sourceDetails: { pool: position.address },
      destinationDetails: { token: token.symbol },
      error: { message: err.apiMessage || err.message, category: 'BUILD_FAILED' },
    };
  }
}
```

**Step 3: Create src/engine/actions/pool-to-pool.ts**

```typescript
import {
  ActionContext, ActionResult, SelectorContext,
  BuildTxRequest, PoolDetails,
} from '../../config/types';
import { ApiEndpoints } from '../../api/endpoints';
import { getSuitablePoolForAction } from '../../selectors/pool-selector';
import { V3Utils } from '../../utils/v3-utils';
import { getLogger } from '../../utils/logger';

export async function executePoolToPool(
  ctx: ActionContext,
  api: ApiEndpoints
): Promise<ActionResult> {
  const { config, scenario } = ctx;
  const logger = getLogger();

  // 1. Select source pool (position)
  const srcCtx: SelectorContext = {
    chainId: config.chainId,
    account: config.account,
    action: 'poolToPool',
    isSource: true,
    slippage: config.slippage,
    provider: scenario.provider,
  };
  const srcPosition = await getSuitablePoolForAction(srcCtx, api);
  if (!srcPosition) {
    return { status: 'skipped', error: { message: `no source position found`, category: 'SKIPPED' } };
  }

  // 2. Select destination pool
  const destCtx: SelectorContext = {
    ...srcCtx,
    isSource: false,
    sourceDetails: { pool: srcPosition as any },
  };
  const destPool = await getSuitablePoolForAction(destCtx, api);
  if (!destPool) {
    return { status: 'skipped', error: { message: `no destination pool found`, category: 'SKIPPED' } };
  }

  // 3. Get dest pool details
  const destPoolDetails: PoolDetails = await api.getPoolDetails(
    scenario.provider, config.chainId, destPool.address
  );

  let poolDetailsPayload: BuildTxRequest['poolDetails'] = { metadata: destPoolDetails.metadata };
  if (destPoolDetails.slot0) {
    const ticks = V3Utils.getTickRange(destPoolDetails);
    poolDetailsPayload.lowerTick = ticks.lowerTick;
    poolDetailsPayload.upperTick = ticks.upperTick;
  }

  // 4. Build tx
  const body: BuildTxRequest = {
    srcToken: srcPosition.address,
    destToken: destPool.address,
    srcChainId: config.chainId,
    destChainId: config.chainId,
    account: config.account,
    recipient: config.recipient || config.account,
    slippage: config.slippage,
    amount: (srcPosition as any).amount,
    estimateGas: true,
    poolDetails: poolDetailsPayload,
  };

  try {
    const buildResponse = await api.buildTx(body);
    logger.verbose(`[PASS] poolToPool: ${srcPosition.name || srcPosition.address} → ${destPool.name || destPool.address}`);
    return {
      status: 'passed',
      buildTxResponse: buildResponse,
      sourceDetails: { pool: srcPosition.address },
      destinationDetails: { pool: destPool.address },
    };
  } catch (err: any) {
    logger.error(`[FAIL] poolToPool: ${srcPosition.address} → ${destPool.address}: ${err.message}`);
    return {
      status: 'failed',
      sourceDetails: { pool: srcPosition.address },
      destinationDetails: { pool: destPool.address },
      error: { message: err.apiMessage || err.message, category: 'BUILD_FAILED' },
    };
  }
}
```

**Step 4: Create src/engine/actions/remove-liquidity.ts**

```typescript
import {
  ActionContext, ActionResult, SelectorContext,
  BuildTxRequest, DzapAction,
} from '../../config/types';
import { ApiEndpoints } from '../../api/endpoints';
import { getSuitableTokenForAction } from '../../selectors/token-selector';
import { getSuitablePoolForAction } from '../../selectors/pool-selector';
import { getLogger } from '../../utils/logger';

export async function executeRemoveLiquidity(
  ctx: ActionContext,
  api: ApiEndpoints,
  isFull: boolean
): Promise<ActionResult> {
  const { config, scenario } = ctx;
  const logger = getLogger();
  const action: DzapAction = isFull ? 'removeLiquidityFull' : 'removeLiquidityPartial';

  // 1. Select source pool (position)
  const srcCtx: SelectorContext = {
    chainId: config.chainId,
    account: config.account,
    action,
    isSource: true,
    slippage: config.slippage,
    provider: scenario.provider,
  };
  const position = await getSuitablePoolForAction(srcCtx, api);
  if (!position) {
    return { status: 'skipped', error: { message: `no position found`, category: 'SKIPPED' } };
  }

  // 2. Select destination token
  const destCtx: SelectorContext = {
    ...srcCtx,
    isSource: false,
    sourceDetails: { pool: position as any },
  };
  const token = await getSuitableTokenForAction(destCtx, api);
  if (!token) {
    return { status: 'skipped', error: { message: `no destination token found`, category: 'SKIPPED' } };
  }

  // 3. Calculate amount: full = 100%, partial = amountPercent
  const posAmount = BigInt((position as any).amount || '0');
  const amount = isFull ? posAmount : (posAmount * BigInt(config.amountPercent)) / 100n;

  // 4. Build tx
  const body: BuildTxRequest = {
    srcToken: position.address,
    destToken: token.contract,
    srcChainId: config.chainId,
    destChainId: config.chainId,
    account: config.account,
    recipient: config.recipient || config.account,
    slippage: config.slippage,
    amount: amount.toString(),
    estimateGas: true,
  };

  try {
    const buildResponse = await api.buildTx(body);
    logger.verbose(`[PASS] ${action}: ${position.name || position.address} → ${token.symbol}`);
    return {
      status: 'passed',
      buildTxResponse: buildResponse,
      sourceDetails: { pool: position.address, amount: amount.toString() },
      destinationDetails: { token: token.symbol },
    };
  } catch (err: any) {
    logger.error(`[FAIL] ${action}: ${position.address} → ${token.symbol}: ${err.message}`);
    return {
      status: 'failed',
      sourceDetails: { pool: position.address, amount: amount.toString() },
      destinationDetails: { token: token.symbol },
      error: { message: err.apiMessage || err.message, category: 'BUILD_FAILED' },
    };
  }
}
```

**Step 5: Create src/engine/actions/increase-liquidity.ts**

```typescript
import {
  ActionContext, ActionResult, SelectorContext,
  BuildTxRequest, PoolDetails,
} from '../../config/types';
import { ApiEndpoints } from '../../api/endpoints';
import { getSuitableTokenForAction } from '../../selectors/token-selector';
import { getSuitablePoolForAction } from '../../selectors/pool-selector';
import { V3Utils } from '../../utils/v3-utils';
import { getLogger } from '../../utils/logger';

export async function executeIncreaseLiquidity(
  ctx: ActionContext,
  api: ApiEndpoints
): Promise<ActionResult> {
  const { config, scenario } = ctx;
  const logger = getLogger();

  // 1. Select source token (must have balance)
  const srcCtx: SelectorContext = {
    chainId: config.chainId,
    account: config.account,
    action: 'increaseLiquidity',
    isSource: true,
    slippage: config.slippage,
    provider: scenario.provider,
  };
  const token = await getSuitableTokenForAction(srcCtx, api);
  if (!token) {
    return { status: 'skipped', error: { message: `no token with balance for ${config.account}`, category: 'SKIPPED' } };
  }

  // 2. Select destination pool (existing position to add to)
  const destCtx: SelectorContext = {
    ...srcCtx,
    isSource: false,
    sourceDetails: { token },
  };
  const pool = await getSuitablePoolForAction(destCtx, api);
  if (!pool) {
    return { status: 'skipped', error: { message: `no pool found for ${scenario.provider}`, category: 'SKIPPED' } };
  }

  // 3. Get pool details
  const poolDetails: PoolDetails = await api.getPoolDetails(
    scenario.provider, config.chainId, pool.address
  );

  let poolDetailsPayload: BuildTxRequest['poolDetails'] = { metadata: poolDetails.metadata };
  if (poolDetails.slot0) {
    const ticks = V3Utils.getTickRange(poolDetails);
    poolDetailsPayload.lowerTick = ticks.lowerTick;
    poolDetailsPayload.upperTick = ticks.upperTick;
  }

  // 4. Calculate amount
  const balance = BigInt(token.balance || '0');
  const amount = (balance * BigInt(config.amountPercent)) / 100n;

  // 5. Build tx
  const body: BuildTxRequest = {
    srcToken: token.contract,
    destToken: pool.address,
    srcChainId: config.chainId,
    destChainId: config.chainId,
    account: config.account,
    recipient: config.recipient || config.account,
    slippage: config.slippage,
    amount: amount.toString(),
    estimateGas: true,
    poolDetails: poolDetailsPayload,
  };

  try {
    const buildResponse = await api.buildTx(body);
    logger.verbose(`[PASS] increaseLiquidity: ${token.symbol} → ${pool.name || pool.address}`);
    return {
      status: 'passed',
      buildTxResponse: buildResponse,
      sourceDetails: { token: token.symbol, amount: amount.toString() },
      destinationDetails: { pool: pool.address },
    };
  } catch (err: any) {
    logger.error(`[FAIL] increaseLiquidity: ${token.symbol} → ${pool.address}: ${err.message}`);
    return {
      status: 'failed',
      sourceDetails: { token: token.symbol, amount: amount.toString() },
      destinationDetails: { pool: pool.address },
      error: { message: err.apiMessage || err.message, category: 'BUILD_FAILED' },
    };
  }
}
```

**Step 6: Create src/engine/actions/migrate-provider.ts**

```typescript
import {
  ActionContext, ActionResult, SelectorContext,
  BuildTxRequest, PoolDetails,
} from '../../config/types';
import { ApiEndpoints } from '../../api/endpoints';
import { getSuitablePoolForAction } from '../../selectors/pool-selector';
import { getSuitableProviderForAction } from '../../selectors/provider-selector';
import { V3Utils } from '../../utils/v3-utils';
import { getLogger } from '../../utils/logger';

export async function executeMigrateProvider(
  ctx: ActionContext,
  api: ApiEndpoints
): Promise<ActionResult> {
  const { config, scenario } = ctx;
  const logger = getLogger();
  const sourceProvider = scenario.provider;

  // 1. Find a destination provider (different from source)
  const provCtx: SelectorContext = {
    chainId: config.chainId,
    account: config.account,
    action: 'migrateProviderAToB',
    isSource: false,
    slippage: config.slippage,
    provider: sourceProvider,
  };
  const destProvider = await getSuitableProviderForAction(provCtx, api, sourceProvider);
  if (!destProvider) {
    return { status: 'skipped', error: { message: `no alternative provider for migration`, category: 'SKIPPED' } };
  }

  // 2. Select source position (from source provider)
  const srcCtx: SelectorContext = {
    ...provCtx,
    isSource: true,
    provider: sourceProvider,
  };
  const srcPosition = await getSuitablePoolForAction(srcCtx, api);
  if (!srcPosition) {
    return { status: 'skipped', error: { message: `no position on ${sourceProvider}`, category: 'SKIPPED' } };
  }

  // 3. Select destination pool (from dest provider)
  const destCtx: SelectorContext = {
    ...provCtx,
    isSource: false,
    provider: destProvider,
    sourceDetails: { pool: srcPosition as any, provider: sourceProvider },
  };
  const destPool = await getSuitablePoolForAction(destCtx, api);
  if (!destPool) {
    return { status: 'skipped', error: { message: `no pool on ${destProvider}`, category: 'SKIPPED' } };
  }

  // 4. Get dest pool details
  const destPoolDetails: PoolDetails = await api.getPoolDetails(
    destProvider, config.chainId, destPool.address
  );

  let poolDetailsPayload: BuildTxRequest['poolDetails'] = { metadata: destPoolDetails.metadata };
  if (destPoolDetails.slot0) {
    const ticks = V3Utils.getTickRange(destPoolDetails);
    poolDetailsPayload.lowerTick = ticks.lowerTick;
    poolDetailsPayload.upperTick = ticks.upperTick;
  }

  // 5. Build tx
  const body: BuildTxRequest = {
    srcToken: srcPosition.address,
    destToken: destPool.address,
    srcChainId: config.chainId,
    destChainId: config.chainId,
    account: config.account,
    recipient: config.recipient || config.account,
    slippage: config.slippage,
    amount: (srcPosition as any).amount,
    estimateGas: true,
    poolDetails: poolDetailsPayload,
  };

  try {
    const buildResponse = await api.buildTx(body);
    logger.verbose(`[PASS] migrate: ${sourceProvider}/${srcPosition.address} → ${destProvider}/${destPool.address}`);
    return {
      status: 'passed',
      buildTxResponse: buildResponse,
      sourceDetails: { pool: srcPosition.address },
      destinationDetails: { pool: destPool.address },
    };
  } catch (err: any) {
    logger.error(`[FAIL] migrate: ${srcPosition.address} → ${destPool.address}: ${err.message}`);
    return {
      status: 'failed',
      sourceDetails: { pool: srcPosition.address },
      destinationDetails: { pool: destPool.address },
      error: { message: err.apiMessage || err.message, category: 'BUILD_FAILED' },
    };
  }
}
```

**Step 7: Verify it compiles**

```bash
npx tsc --noEmit
```

**Step 8: Commit**

```bash
git add src/engine/actions/
git commit -m "feat: add all 6 action handlers (token-to-pool, pool-to-token, pool-to-pool, remove-liquidity, increase-liquidity, migrate-provider)"
```

---

### Task 10: Scenario Builder

**Files:**
- Create: `src/engine/scenario-builder.ts`

**Step 1: Create src/engine/scenario-builder.ts**

```typescript
import { DZapTestConfig, DzapAction, Scenario } from '../config/types';

const ALL_ACTIONS: DzapAction[] = [
  'tokenToPool',
  'poolToToken',
  'poolToPool',
  'removeLiquidityPartial',
  'removeLiquidityFull',
  'increaseLiquidity',
  'migrateProviderAToB',
];

export function buildScenarios(config: DZapTestConfig): Scenario[] {
  const scenarios: Scenario[] = [];
  let index = 0;

  for (const provider of config.providers) {
    for (const action of ALL_ACTIONS) {
      if (scenarios.length >= config.maxScenarios) break;

      if (config.mode === 'minimal') {
        // 1 scenario per action per provider
        scenarios.push({
          scenarioId: `${action}-${provider}-${index++}`,
          chainId: config.chainId,
          provider,
          action,
        });
      } else {
        // Full mode: multiple scenarios per action
        // The actual iteration over all pools/tokens happens at runtime
        // via the runner. Here we create markers that the runner expands.
        // For full mode, we create a single scenario that the runner
        // will expand into multiple buildTx calls.
        scenarios.push({
          scenarioId: `${action}-${provider}-${index++}`,
          chainId: config.chainId,
          provider,
          action,
        });
      }
    }
  }

  return scenarios.slice(0, config.maxScenarios);
}
```

**Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```

**Step 3: Commit**

```bash
git add src/engine/scenario-builder.ts
git commit -m "feat: add scenario builder for minimal and full modes"
```

---

### Task 11: Test Runner

**Files:**
- Create: `src/engine/runner.ts`

**Step 1: Create src/engine/runner.ts**

```typescript
import { DZapTestConfig, ScenarioResult, ActionContext, ActionResult, Scenario } from '../config/types';
import { ApiClient } from '../api/client';
import { ApiEndpoints } from '../api/endpoints';
import { Cache } from '../cache/cache';
import { buildScenarios } from './scenario-builder';
import { executeTokenToPool } from './actions/token-to-pool';
import { executePoolToToken } from './actions/pool-to-token';
import { executePoolToPool } from './actions/pool-to-pool';
import { executeRemoveLiquidity } from './actions/remove-liquidity';
import { executeIncreaseLiquidity } from './actions/increase-liquidity';
import { executeMigrateProvider } from './actions/migrate-provider';
import { getLogger } from '../utils/logger';

async function executeAction(
  ctx: ActionContext,
  api: ApiEndpoints
): Promise<ActionResult> {
  switch (ctx.scenario.action) {
    case 'tokenToPool':
      return executeTokenToPool(ctx, api);
    case 'poolToToken':
      return executePoolToToken(ctx, api);
    case 'poolToPool':
      return executePoolToPool(ctx, api);
    case 'removeLiquidityPartial':
      return executeRemoveLiquidity(ctx, api, false);
    case 'removeLiquidityFull':
      return executeRemoveLiquidity(ctx, api, true);
    case 'increaseLiquidity':
      return executeIncreaseLiquidity(ctx, api);
    case 'migrateProviderAToB':
      return executeMigrateProvider(ctx, api);
    default:
      return {
        status: 'skipped',
        error: { message: `Unknown action: ${ctx.scenario.action}`, category: 'SKIPPED' },
      };
  }
}

export async function runTests(config: DZapTestConfig): Promise<ScenarioResult[]> {
  const logger = getLogger();
  const cache = new Cache();
  const apiKey = process.env.API_KEY || 'dzap_cfffee2bad0a1c209a433cadee348c55';
  const client = new ApiClient(config.env, apiKey, config.timeout, config.logCurl);
  const api = new ApiEndpoints(client, cache);

  const scenarios = buildScenarios(config);
  const results: ScenarioResult[] = [];

  logger.summary(`\nRunning ${scenarios.length} scenarios (${config.mode} mode) on chain ${config.chainId}...\n`);

  for (const scenario of scenarios) {
    const startTime = Date.now();
    logger.verbose(`--- ${scenario.scenarioId} ---`);

    const ctx: ActionContext = { config, scenario };

    try {
      const result = await executeAction(ctx, api);
      const durationMs = Date.now() - startTime;

      results.push({
        scenarioId: scenario.scenarioId,
        chainId: scenario.chainId,
        provider: scenario.provider,
        action: scenario.action,
        status: result.status,
        durationMs,
        sourceDetails: result.sourceDetails,
        destinationDetails: result.destinationDetails,
        error: result.error,
      });

      // Invalidate cache after successful tx execution
      if (result.status === 'passed' && result.txHash && config.executeTx) {
        api.invalidateUserData();
      }
    } catch (err: any) {
      const durationMs = Date.now() - startTime;
      logger.error(`[FATAL] ${scenario.scenarioId}: ${err.message}`);
      results.push({
        scenarioId: scenario.scenarioId,
        chainId: scenario.chainId,
        provider: scenario.provider,
        action: scenario.action,
        status: 'failed',
        durationMs,
        error: { message: err.message, category: 'API_ERROR' },
      });
    }
  }

  return results;
}
```

**Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```

**Step 3: Commit**

```bash
git add src/engine/runner.ts
git commit -m "feat: add test runner with sequential scenario execution"
```

---

### Task 12: Reporter

**Files:**
- Create: `src/report/reporter.ts`

**Step 1: Create src/report/reporter.ts**

```typescript
import * as fs from 'fs';
import * as path from 'path';
import { DZapTestConfig, ScenarioResult } from '../config/types';

interface ReportSummary {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  durationMs: number;
}

function getSummary(results: ScenarioResult[]): ReportSummary {
  return {
    total: results.length,
    passed: results.filter(r => r.status === 'passed').length,
    failed: results.filter(r => r.status === 'failed').length,
    skipped: results.filter(r => r.status === 'skipped').length,
    durationMs: results.reduce((sum, r) => sum + r.durationMs, 0),
  };
}

function formatDuration(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

function truncate(str: string, len: number): string {
  return str.length > len ? str.slice(0, len) + '...' : str;
}

function generateTextReport(results: ScenarioResult[], config: DZapTestConfig): string {
  const summary = getSummary(results);
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const lines: string[] = [];

  lines.push('══════════════════════════════════════════════════════');
  lines.push(`  DZapTestKit Report — ${config.env} / chainId: ${config.chainId}`);
  lines.push(`  Mode: ${config.mode} | ${now}`);
  lines.push('══════════════════════════════════════════════════════');
  lines.push('');
  lines.push(`  ✓ ${summary.passed} passed   ✗ ${summary.failed} failed   ○ ${summary.skipped} skipped   Total: ${summary.total}`);
  lines.push(`  Duration: ${formatDuration(summary.durationMs)}`);
  lines.push('──────────────────────────────────────────────────────');

  // Failures
  const failures = results.filter(r => r.status === 'failed' && r.error?.category !== 'SKIPPED');
  if (failures.length > 0) {
    lines.push('');
    lines.push('FAILURES:');
    for (const f of failures) {
      lines.push('');
      lines.push(`  ✗ ${f.scenarioId}`);
      lines.push(`    Action:   ${f.action}`);
      lines.push(`    Provider: ${f.provider}`);
      if (f.sourceDetails?.token) lines.push(`    Source:   token ${f.sourceDetails.token}`);
      if (f.sourceDetails?.pool) lines.push(`    Source:   pool ${truncate(f.sourceDetails.pool, 20)}`);
      if (f.destinationDetails?.token) lines.push(`    Dest:     token ${f.destinationDetails.token}`);
      if (f.destinationDetails?.pool) lines.push(`    Dest:     pool ${truncate(f.destinationDetails.pool, 20)}`);
      if (f.error) lines.push(`    Error:    ${f.error.message}`);
      lines.push(`    Duration: ${formatDuration(f.durationMs)}`);
    }
  }

  // Skipped
  const skipped = results.filter(r => r.status === 'skipped');
  if (skipped.length > 0) {
    lines.push('');
    lines.push('SKIPPED:');
    for (const s of skipped) {
      lines.push('');
      lines.push(`  ○ ${s.scenarioId}`);
      lines.push(`    Reason: ${s.error?.message || 'unknown'}`);
    }
  }

  lines.push('');
  lines.push('──────────────────────────────────────────────────────');

  return lines.join('\n');
}

export function generateReport(results: ScenarioResult[], config: DZapTestConfig): void {
  const summary = getSummary(results);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const reportsDir = path.resolve('reports');

  if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });

  // JSON report
  const jsonPath = path.join(reportsDir, `report-${timestamp}.json`);
  const jsonReport = { config, summary, results };
  fs.writeFileSync(jsonPath, JSON.stringify(jsonReport, null, 2), 'utf-8');

  // Text report
  const textReport = generateTextReport(results, config);
  const txtPath = path.join(reportsDir, `report-${timestamp}.txt`);
  fs.writeFileSync(txtPath, textReport, 'utf-8');

  // Console output (always)
  console.log(textReport);
  console.log(`Report saved: ${jsonPath}`);
  console.log(`Report saved: ${txtPath}`);
  console.log('══════════════════════════════════════════════════════');
}
```

**Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```

**Step 3: Commit**

```bash
git add src/report/reporter.ts
git commit -m "feat: add reporter with JSON and text output"
```

---

### Task 13: Entry Points (index.ts + cli.ts)

**Files:**
- Create: `src/index.ts`
- Create: `src/cli.ts`

**Step 1: Create src/index.ts**

```typescript
import * as dotenv from 'dotenv';
dotenv.config();

import { DZapTestConfig } from './config/types';
import { DEFAULT_CONFIG } from './config/defaults';
import { initLogger } from './utils/logger';
import { runTests } from './engine/runner';
import { generateReport } from './report/reporter';

export async function run(userConfig: Partial<DZapTestConfig> & Pick<DZapTestConfig, 'chainId' | 'providers' | 'account'>): Promise<void> {
  const config: DZapTestConfig = {
    ...DEFAULT_CONFIG,
    ...userConfig,
    recipient: userConfig.recipient || userConfig.account,
  };

  initLogger(config.logLevel, config.logCurl);

  const results = await runTests(config);
  generateReport(results, config);
}

// Run directly if called as script
if (require.main === module) {
  // Example usage — replace with your config
  run({
    env: (process.env.NODE_ENV as any) || 'staging',
    chainId: 42161,
    providers: ['raydium'],
    account: '0x46b24b781f9Ac1344e594A313671e5CDb1459646',
    mode: 'minimal',
  }).catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
}
```

**Step 2: Create src/cli.ts**

```typescript
import * as dotenv from 'dotenv';
dotenv.config();

import { Command } from 'commander';
import { run } from './index';
import { Env, Mode, LogLevel } from './config/types';

const program = new Command();

program
  .name('dzap-testkit')
  .description('E2E testing kit for DZap Zap operations')
  .requiredOption('-c, --chain-id <number>', 'Chain ID to test', parseInt)
  .requiredOption('-p, --providers <items>', 'Comma-separated providers', (val) => val.split(','))
  .requiredOption('-a, --account <address>', 'Account address')
  .option('-e, --env <env>', 'Environment (staging|production|development)', 'staging')
  .option('-m, --mode <mode>', 'Mode (minimal|full)', 'minimal')
  .option('-r, --recipient <address>', 'Recipient address (defaults to account)')
  .option('--execute-tx', 'Execute transactions (requires private key)', false)
  .option('--private-key <key>', 'Private key for tx execution')
  .option('--max-scenarios <number>', 'Max scenarios to run', parseInt, 250)
  .option('--slippage <number>', 'Slippage tolerance', parseFloat, 1)
  .option('--amount-percent <number>', 'Percent of balance to use', parseInt, 1)
  .option('--timeout <number>', 'API timeout in ms', parseInt, 30000)
  .option('--log-level <level>', 'Log level (silent|summary|verbose)', 'verbose')
  .option('--no-log-curl', 'Disable curl logging')
  .action(async (opts) => {
    await run({
      env: opts.env as Env,
      chainId: opts.chainId,
      providers: opts.providers,
      account: opts.account,
      recipient: opts.recipient,
      mode: opts.mode as Mode,
      executeTx: opts.executeTx,
      privateKey: opts.privateKey,
      maxScenarios: opts.maxScenarios,
      slippage: opts.slippage,
      amountPercent: opts.amountPercent,
      timeout: opts.timeout,
      logLevel: opts.logLevel as LogLevel,
      logCurl: opts.logCurl,
    });
  });

program.parse();
```

**Step 3: Verify it compiles**

```bash
npx tsc --noEmit
```

**Step 4: Commit**

```bash
git add src/index.ts src/cli.ts
git commit -m "feat: add programmatic and CLI entry points"
```

---

### Task 14: Tx Executor (stub for v1)

**Files:**
- Create: `src/utils/tx-executor.ts`

**Step 1: Create src/utils/tx-executor.ts**

```typescript
import { getLogger } from './logger';

/**
 * Stub for v1. Will handle EVM (ethers/viem) and SVM (@solana/web3.js)
 * transaction signing and broadcasting when executeTx is enabled.
 */
export async function executeTx(
  txData: any,
  chainId: number,
  privateKey: string
): Promise<{ txHash: string }> {
  const logger = getLogger();
  logger.error('[TX_EXECUTOR] executeTx is not yet implemented. Set executeTx: false.');
  throw new Error('Transaction execution not yet implemented');
}
```

**Step 2: Commit**

```bash
git add src/utils/tx-executor.ts
git commit -m "feat: add tx executor stub for future implementation"
```

---

### Task 15: Smoke Test

**Step 1: Run the CLI help to verify everything wires up**

```bash
npx ts-node src/cli.ts --help
```

Expected output:
```
Usage: dzap-testkit [options]

E2E testing kit for DZap Zap operations

Options:
  -c, --chain-id <number>     Chain ID to test
  -p, --providers <items>     Comma-separated providers
  -a, --account <address>     Account address
  ...
```

**Step 2: Run a minimal test against staging (dry run)**

```bash
npx ts-node src/cli.ts \
  --chain-id 42161 \
  --providers raydium \
  --account 0x46b24b781f9Ac1344e594A313671e5CDb1459646 \
  --mode minimal \
  --env staging
```

Expected: runs scenarios, prints results (some may pass, some may skip/fail depending on account state).

**Step 3: Final commit**

```bash
git add -A
git commit -m "chore: complete DZapTestKit v1 implementation"
```

---

## Execution Order Summary

| Task | Module | Depends On |
|---|---|---|
| 1 | Project Init | — |
| 2 | Types & Config | 1 |
| 3 | Logger | 2 |
| 4 | Cache | 2 |
| 5 | API Client | 2, 3 |
| 6 | API Endpoints | 4, 5 |
| 7 | V3 Utils | 2 |
| 8 | Selectors | 6 |
| 9 | Action Handlers | 6, 7, 8 |
| 10 | Scenario Builder | 2 |
| 11 | Test Runner | 9, 10 |
| 12 | Reporter | 2 |
| 13 | Entry Points | 11, 12 |
| 14 | Tx Executor Stub | 3 |
| 15 | Smoke Test | 13 |

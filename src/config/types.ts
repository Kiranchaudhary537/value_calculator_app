// === Config ===

export type Env = "staging" | "production" | "development";
export type Mode = "minimal" | "full";
export type LogLevel = "silent" | "summary" | "verbose";

export interface DZapTestConfig {
  env: Env;
  chainId: number;
  providers: string[];
  account: string;
  recipient?: string;
  mode: Mode;
  actions: DzapAction[];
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
  | "tokenToPool"
  | "poolToToken"
  | "poolToPool"
  | "removeLiquidityPartial"
  | "removeLiquidityFull"
  | "increaseLiquidity"
  | "migrateProviderAToB";

export const ALL_ACTIONS: DzapAction[] = [
  "tokenToPool",
  "poolToToken",
  "poolToPool",
  "removeLiquidityPartial",
  "removeLiquidityFull",
  "increaseLiquidity",
  "migrateProviderAToB",
];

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
  metadata: Record<string, unknown>;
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
  nftDetails?: {
    id: string;
    manager: string;
  };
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
    stables: Record<
      string,
      { symbol: string; address: string; decimals: number }
    >;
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
    metadata?: Record<string, unknown>;
  };
}

// === API Error ===

export class ApiError extends Error {
  statusCode: number;
  apiMessage: string;

  constructor(statusCode: number, apiMessage: string) {
    super(`[${statusCode}] ${apiMessage}`);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.apiMessage = apiMessage;
  }
}

// === API Response Wrappers ===

export interface ZapApiResponse<T> {
  status: string;
  data: T;
}

export interface PoolsResponse {
  pools: Pool[];
  count?: number;
}

export interface PositionsResponse {
  positions: Position[];
  count: number;
}

export interface BuildTxResponse {
  status: string;
  data: Record<string, unknown>;
}

export interface StatusResponse {
  status: string;
  data: Record<string, unknown>;
}

export interface ProviderInfo {
  name: string;
  id?: string;
}

// === Selectors ===

export interface SelectorContext {
  chainId: number;
  account: string;
  action: DzapAction;
  isSource: boolean;
  slippage: number;
  provider: string;
  sourceDetails?: { token?: Token; pool?: Pool | Position; provider?: string };
  destinationDetails?: {
    token?: Token;
    pool?: Pool | Position;
    provider?: string;
  };
}

// === Results ===

export type ErrorCategory =
  | "API_ERROR"
  | "BUILD_FAILED"
  | "TX_FAILED"
  | "VERIFICATION_FAILED"
  | "SKIPPED";
export type ScenarioStatus = "passed" | "failed" | "skipped";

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
  buildTxResponse?: BuildTxResponse;
  txHash?: string;
  sourceDetails?: { token?: string; amount?: string; pool?: string };
  destinationDetails?: { token?: string; amount?: string; pool?: string };
  error?: { message: string; category: ErrorCategory };
}

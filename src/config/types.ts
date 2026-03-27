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

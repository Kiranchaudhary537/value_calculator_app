export type ChainData = {
  [key: number]: BaseChain;
};

export type ApiRpcResponse = {
  url: string;
  keyRequired: boolean;
  keyType?: string;
};

type DisabledPermitTokens = { eip2612: string[] };

export type BaseChain = {
  type: "evm" | "svm";
  name: string;
  coin: string;
  id: number;
  logo: string;
  mainnet: boolean;
  rpcConfigs: ApiRpcResponse[];
  chainName: string;
  pricingAvailable: boolean;
  balanceAvailable: boolean;
  unmarshalDetails?: {
    name: string;
    wNativeCurrency: string;
  };
  contracts?: Partial<{
    zap: string;
    router: string;
    walletFactory: string;
    alm: string;
    automation: string;
    dca: string;
  }>;
  pricingSource: string;
  balanceSource: string;
  tokenlistUrl?: string;
  multicallAddress?: string;
  blockExplorerUrl: string;
  wNativeToken?: string;
  addressPatterns?: string;
  coingecko?: {
    chainKey: string;
    nativeTokenKey: string;
  };
  alchemy: {
    chainName: string;
    tokenApiEnabled: boolean; //used for balance,portfolio
    priceApiEnabled: boolean; //used for price
  };
  permitDisabledTokens?: DisabledPermitTokens;
  tokens?: {
    native: ChainToken;
    wnative?: ChainToken;
    stables?: Partial<{
      usdc: ChainToken;
      usdt: ChainToken;
      usdt0: ChainToken;
    }>;
  };
};

export type ChainToken = {
  symbol: string;
  address: string;
  decimals: number;
};

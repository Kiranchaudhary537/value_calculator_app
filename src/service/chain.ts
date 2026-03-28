import { ApiEndpoints } from "../api/endpoints";
import { Chain } from "../config/types";

export class ChainsConfig {
  private static instance: ChainsConfig;
  private chains: Record<number, Chain> = {};
  private initialized = false;

  static getInstance(): ChainsConfig {
    if (!ChainsConfig.instance) {
      ChainsConfig.instance = new ChainsConfig();
    }
    return ChainsConfig.instance;
  }

  static reset(): void {
    ChainsConfig.instance = new ChainsConfig();
  }

  async initialize(api: ApiEndpoints): Promise<void> {
    const chainsList = await api.getChains();
    this.chains = {};
    for (const chain of chainsList) {
      this.chains[chain.chainId] = chain;
    }
    this.initialized = true;
  }

  getChain(chainId: number): Chain {
    this.ensureInitialized();
    const chain = this.chains[chainId];
    if (!chain) {
      throw new Error(`Chain ${chainId} not found in config`);
    }
    return chain;
  }

  hasChain(chainId: number): boolean {
    this.ensureInitialized();
    return chainId in this.chains;
  }

  getAllChainIds(): number[] {
    this.ensureInitialized();
    return Object.keys(this.chains).map(Number);
  }

  // --- Token identification ---

  isNativeToken(chainId: number, address: string): boolean {
    const chain = this.chains[chainId];
    if (!chain?.tokens?.native) return false;
    return addressEq(chain.tokens.native.address, address);
  }

  isWrappedNativeToken(chainId: number, address: string): boolean {
    const chain = this.chains[chainId];
    if (!chain?.tokens?.wnative) return false;
    return addressEq(chain.tokens.wnative.address, address);
  }

  isNativeOrWrapped(chainId: number, address: string): boolean {
    return (
      this.isNativeToken(chainId, address) ||
      this.isWrappedNativeToken(chainId, address)
    );
  }

  isStableToken(chainId: number, address: string): boolean {
    const chain = this.chains[chainId];
    if (!chain?.tokens?.stables) return false;
    return Object.values(chain.tokens.stables).some((s) =>
      addressEq(s.address, address),
    );
  }

  // --- Token address getters ---

  getNativeTokenAddress(chainId: number): string | undefined {
    return this.chains[chainId]?.tokens?.native?.address;
  }

  getWrappedNativeAddress(chainId: number): string | undefined {
    return this.chains[chainId]?.tokens?.wnative?.address;
  }

  getStableAddresses(chainId: number): string[] {
    const stables = this.chains[chainId]?.tokens?.stables;
    if (!stables) return [];
    return Object.values(stables).map((s) => s.address);
  }

  private ensureInitialized(): void {
    if (!this.initialized) {
      throw new Error("ChainsConfig not initialized. Call initialize() first.");
    }
  }
}

function addressEq(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

// Convenience exports
export const getChainData = (chainId: number) =>
  ChainsConfig.getInstance().getChain(chainId);

export const isNativeToken = (chainId: number, address: string) =>
  ChainsConfig.getInstance().isNativeToken(chainId, address);

export const isWrappedNativeToken = (chainId: number, address: string) =>
  ChainsConfig.getInstance().isWrappedNativeToken(chainId, address);

export const isNativeOrWrapped = (chainId: number, address: string) =>
  ChainsConfig.getInstance().isNativeOrWrapped(chainId, address);

export const isStableToken = (chainId: number, address: string) =>
  ChainsConfig.getInstance().isStableToken(chainId, address);

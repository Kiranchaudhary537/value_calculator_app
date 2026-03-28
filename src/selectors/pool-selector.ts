import { ApiEndpoints } from "../api/endpoints";
import { Pool, Position, SelectorContext } from "../config/types";
import { getLogger } from "../utils/logger";

const STABLE_SYMBOLS = [
  "usdc",
  "usdt",
  "usdt0",
  "dai",
  "usdc.e",
  "usdt.e",
  "dai.e",
  "usd₮0",
  "usds",
];

function isStablePool(pool: Pool): boolean {
  if (!pool.underlyingAssets) return false;
  return pool.underlyingAssets.every((a) =>
    STABLE_SYMBOLS.includes(a.symbol.toLowerCase()),
  );
}

function isNativePool(pool: Pool): boolean {
  if (!pool.underlyingAssets) return false;
  return pool.underlyingAssets.some(
    (a) =>
      a.symbol.toLowerCase() === "eth" ||
      a.symbol.toLowerCase() === "sol" ||
      a.symbol.toLowerCase().startsWith("w"),
  );
}

function isMixedPoolOfStablesAndNatives(pool: Pool): boolean {
  if (!pool.underlyingAssets) return false;
  return (
    pool.underlyingAssets.some((a) =>
      STABLE_SYMBOLS.includes(a.symbol.toLowerCase()),
    ) &&
    pool.underlyingAssets.some(
      (a) =>
        a.symbol.toLowerCase() === "eth" ||
        a.symbol.toLowerCase() === "sol" ||
        a.symbol.toLowerCase().startsWith("w"),
    )
  );
}

function isMixedPoolOfStablesAndVolatiles(pool: Pool): boolean {
  if (!pool.underlyingAssets) return false;
  return pool.underlyingAssets.some((a) =>
    STABLE_SYMBOLS.includes(a.symbol.toLowerCase()),
  );
}

function pickPoolByPreference(pools: Pool[]): Pool | null {
  const stables = pools.filter(isStablePool);
  if (stables.length > 0)
    return stables[Math.floor(Math.random() * stables.length)];

  const native = pools.filter(isNativePool);
  if (native.length > 0)
    return native[Math.floor(Math.random() * native.length)];

  const mixedStablesAndNatives = pools.filter(isMixedPoolOfStablesAndNatives);
  if (mixedStablesAndNatives.length > 0)
    return mixedStablesAndNatives[
      Math.floor(Math.random() * mixedStablesAndNatives.length)
    ];

  const mixedStablesAndVolatiles = pools.filter(
    isMixedPoolOfStablesAndVolatiles,
  );
  if (mixedStablesAndVolatiles.length > 0)
    return mixedStablesAndVolatiles[
      Math.floor(Math.random() * mixedStablesAndVolatiles.length)
    ];

  const subset = pools.slice(0, 5);
  if (subset.length > 0)
    return subset[Math.floor(Math.random() * subset.length)];

  return null;
}

export async function getSuitablePoolForAction(
  ctx: SelectorContext,
  api: ApiEndpoints,
): Promise<Pool | Position | null> {
  const logger = getLogger();

  if (ctx.isSource) {
    // Source: user must have a position
    const { positions } = await api.getPositions(
      ctx.provider,
      ctx.chainId,
      ctx.account,
    );
    if (!positions || positions.length === 0) {
      logger.skip(
        `${ctx.action}-${ctx.provider}`,
        `no positions found for account ${ctx.account} on ${ctx.provider}/${ctx.chainId}`,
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
        `no pools found for ${ctx.provider} on chain ${ctx.chainId}`,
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
  provider: string,
  chainId: number,
  api: ApiEndpoints,
): Promise<Pool[]> {
  const { pools } = await api.getPools(provider, chainId);
  return pools || [];
}

/**
 * Get ALL positions for full mode iteration.
 */
export async function getAllPositions(
  provider: string,
  chainId: number,
  account: string,
  api: ApiEndpoints,
): Promise<Position[]> {
  const { positions } = await api.getPositions(provider, chainId, account);
  return positions || [];
}

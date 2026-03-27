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

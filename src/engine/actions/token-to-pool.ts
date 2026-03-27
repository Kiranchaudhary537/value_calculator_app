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

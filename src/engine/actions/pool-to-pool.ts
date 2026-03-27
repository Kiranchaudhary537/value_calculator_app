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

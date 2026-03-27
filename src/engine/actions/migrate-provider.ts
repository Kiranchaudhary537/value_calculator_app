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

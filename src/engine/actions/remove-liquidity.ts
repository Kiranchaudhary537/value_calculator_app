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

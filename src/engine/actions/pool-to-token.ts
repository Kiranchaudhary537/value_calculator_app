import {
  ActionContext, ActionResult, SelectorContext,
  BuildTxRequest,
} from '../../config/types';
import { ApiEndpoints } from '../../api/endpoints';
import { getSuitableTokenForAction } from '../../selectors/token-selector';
import { getSuitablePoolForAction } from '../../selectors/pool-selector';
import { getLogger } from '../../utils/logger';

export async function executePoolToToken(
  ctx: ActionContext,
  api: ApiEndpoints
): Promise<ActionResult> {
  const { config, scenario } = ctx;
  const logger = getLogger();

  // 1. Select source pool (must have position)
  const srcCtx: SelectorContext = {
    chainId: config.chainId,
    account: config.account,
    action: 'poolToToken',
    isSource: true,
    slippage: config.slippage,
    provider: scenario.provider,
  };
  const position = await getSuitablePoolForAction(srcCtx, api);
  if (!position) {
    return { status: 'skipped', error: { message: `no position found for ${config.account}`, category: 'SKIPPED' } };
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

  // 3. Build tx
  const body: BuildTxRequest = {
    srcToken: position.address,
    destToken: token.contract,
    srcChainId: config.chainId,
    destChainId: config.chainId,
    account: config.account,
    recipient: config.recipient || config.account,
    slippage: config.slippage,
    amount: (position as any).amount,
    estimateGas: true,
  };

  try {
    const buildResponse = await api.buildTx(body);
    logger.verbose(`[PASS] poolToToken: ${position.name || position.address} → ${token.symbol}`);
    return {
      status: 'passed',
      buildTxResponse: buildResponse,
      sourceDetails: { pool: position.address, amount: (position as any).amount },
      destinationDetails: { token: token.symbol },
    };
  } catch (err: any) {
    logger.error(`[FAIL] poolToToken: ${position.name || position.address} → ${token.symbol}: ${err.message}`);
    return {
      status: 'failed',
      sourceDetails: { pool: position.address },
      destinationDetails: { token: token.symbol },
      error: { message: err.apiMessage || err.message, category: 'BUILD_FAILED' },
    };
  }
}

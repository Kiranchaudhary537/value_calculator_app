import { ActionContext, ActionResult } from '../../config/types';
import { ApiEndpoints } from '../../api/endpoints';
import { getSuitableTokenForAction } from '../../selectors/token-selector';
import { getSuitablePoolForAction } from '../../selectors/pool-selector';
import {
  createSelectorContext, withSourceDetails, fetchPoolDetailsPayload,
  buildBaseTxRequest, calculateTokenAmount, skipped, executeBuildTx,
} from './shared';

export async function executeIncreaseLiquidity(
  ctx: ActionContext,
  api: ApiEndpoints
): Promise<ActionResult> {
  const srcCtx = createSelectorContext(ctx, 'increaseLiquidity', true);
  const token = await getSuitableTokenForAction(srcCtx, api);
  if (!token) return skipped(`no token with balance for ${ctx.config.account}`);

  const destCtx = withSourceDetails(srcCtx, { token });
  const pool = await getSuitablePoolForAction(destCtx, api);
  if (!pool) return skipped(`no pool found for ${ctx.scenario.provider}`);

  const { payload } = await fetchPoolDetailsPayload(api, ctx.scenario.provider, ctx.config.chainId, pool.address);
  const amount = calculateTokenAmount(token.balance, ctx.config.amountPercent);

  return executeBuildTx(api, {
    ...buildBaseTxRequest(ctx),
    srcToken: token.contract,
    destToken: pool.address,
    amount: amount.toString(),
    poolDetails: payload,
  }, 'increaseLiquidity', token.symbol, pool.name || pool.address,
    { token: token.symbol, amount: amount.toString() },
    { pool: pool.address }
  );
}

import { ActionContext, ActionResult, Position, DzapAction } from '../../config/types';
import { ApiEndpoints } from '../../api/endpoints';
import { getSuitableTokenForAction } from '../../selectors/token-selector';
import { getSuitablePoolForAction } from '../../selectors/pool-selector';
import {
  createSelectorContext, withSourceDetails, buildBaseTxRequest,
  skipped, executeBuildTx, getPoolLabel, getPositionAmount,
} from './shared';

export async function executeRemoveLiquidity(
  ctx: ActionContext,
  api: ApiEndpoints,
  isFull: boolean
): Promise<ActionResult> {
  const action: DzapAction = isFull ? 'removeLiquidityFull' : 'removeLiquidityPartial';

  const srcCtx = createSelectorContext(ctx, action, true);
  const position = await getSuitablePoolForAction(srcCtx, api) as Position | null;
  if (!position) return skipped('no position found');

  const destCtx = withSourceDetails(srcCtx, { pool: position });
  const token = await getSuitableTokenForAction(destCtx, api);
  if (!token) return skipped('no destination token found');

  const posAmount = BigInt(getPositionAmount(position));
  const amount = isFull ? posAmount : (posAmount * BigInt(ctx.config.amountPercent)) / 100n;

  return executeBuildTx(api, {
    ...buildBaseTxRequest(ctx),
    srcToken: position.address,
    destToken: token.contract,
    amount: amount.toString(),
  }, action, getPoolLabel(position), token.symbol,
    { pool: position.address, amount: amount.toString() },
    { token: token.symbol }
  );
}

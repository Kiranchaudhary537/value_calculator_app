import { ActionContext, ActionResult, Position } from '../../config/types';
import { ApiEndpoints } from '../../api/endpoints';
import { getSuitableTokenForAction } from '../../selectors/token-selector';
import { getSuitablePoolForAction } from '../../selectors/pool-selector';
import {
  createSelectorContext, withSourceDetails, buildBaseTxRequest,
  skipped, executeBuildTx, getPoolLabel, getPositionAmount,
} from './shared';

export async function executePoolToToken(
  ctx: ActionContext,
  api: ApiEndpoints
): Promise<ActionResult> {
  const srcCtx = createSelectorContext(ctx, 'poolToToken', true);
  const position = await getSuitablePoolForAction(srcCtx, api) as Position | null;
  if (!position) return skipped(`no position found for ${ctx.config.account}`);

  const destCtx = withSourceDetails(srcCtx, { pool: position });
  const token = await getSuitableTokenForAction(destCtx, api);
  if (!token) return skipped('no destination token found');

  const amount = getPositionAmount(position);

  return executeBuildTx(api, {
    ...buildBaseTxRequest(ctx),
    srcToken: position.address,
    destToken: token.contract,
    amount,
  }, 'poolToToken', getPoolLabel(position), token.symbol,
    { pool: position.address, amount },
    { token: token.symbol }
  );
}

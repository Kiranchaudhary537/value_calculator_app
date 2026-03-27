import { ActionContext, ActionResult, Position } from '../../config/types';
import { ApiEndpoints } from '../../api/endpoints';
import { getSuitablePoolForAction } from '../../selectors/pool-selector';
import {
  createSelectorContext, withSourceDetails, fetchPoolDetailsPayload,
  buildBaseTxRequest, skipped, executeBuildTx, getPoolLabel, getPositionAmount,
} from './shared';

export async function executePoolToPool(
  ctx: ActionContext,
  api: ApiEndpoints
): Promise<ActionResult> {
  const srcCtx = createSelectorContext(ctx, 'poolToPool', true);
  const srcPosition = await getSuitablePoolForAction(srcCtx, api) as Position | null;
  if (!srcPosition) return skipped('no source position found');

  const destCtx = withSourceDetails(srcCtx, { pool: srcPosition });
  const destPool = await getSuitablePoolForAction(destCtx, api);
  if (!destPool) return skipped('no destination pool found');

  const { payload } = await fetchPoolDetailsPayload(api, ctx.scenario.provider, ctx.config.chainId, destPool.address);

  return executeBuildTx(api, {
    ...buildBaseTxRequest(ctx),
    srcToken: srcPosition.address,
    destToken: destPool.address,
    amount: getPositionAmount(srcPosition),
    poolDetails: payload,
  }, 'poolToPool', getPoolLabel(srcPosition), getPoolLabel(destPool),
    { pool: srcPosition.address },
    { pool: destPool.address }
  );
}

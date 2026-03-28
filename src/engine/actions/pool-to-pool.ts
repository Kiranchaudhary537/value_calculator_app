import { ApiEndpoints } from "../../api/endpoints";
import { ActionContext, ActionResult, Position } from "../../config/types";
import { getSuitablePoolForAction } from "../../selectors/pool-selector";
import {
  buildBaseTxRequest,
  buildPositionPayload,
  createSelectorContext,
  executeBuildTx,
  fetchPoolDetailsPayload,
  getAmountForDestPool,
  getPoolLabel,
  getPositionAmount,
  skipped,
  withSourceDetails,
} from "./shared";

export async function executePoolToPool(
  ctx: ActionContext,
  api: ApiEndpoints,
): Promise<ActionResult> {
  const srcCtx = createSelectorContext(ctx, "poolToPool", true);
  const srcPosition = (await getSuitablePoolForAction(
    srcCtx,
    api,
  )) as Position | null;
  if (!srcPosition) return skipped("no source position found");

  const destCtx = withSourceDetails(srcCtx, { pool: srcPosition });
  const destPool = await getSuitablePoolForAction(destCtx, api);
  if (!destPool) return skipped("no destination pool found");

  const [sourcePoolDetails, destPoolDetails] = await Promise.all([
    api.getPoolDetails(
      ctx.scenario.provider,
      ctx.config.chainId,
      srcPosition.address,
    ),
    fetchPoolDetailsPayload(
      api,
      ctx.scenario.provider,
      ctx.config.chainId,
      destPool.address,
    ),
  ]);

  const sourceAmount = getPositionAmount(srcPosition);
  const amount = getAmountForDestPool(sourceAmount, sourcePoolDetails);

  return executeBuildTx(
    api,
    {
      ...buildBaseTxRequest(ctx),
      srcToken: srcPosition.address,
      destToken: destPool.address,
      amount,
      poolDetails: destPoolDetails.payload,
      positionDetails: buildPositionPayload(srcPosition),
    },
    "poolToPool",
    getPoolLabel(srcPosition),
    getPoolLabel(destPool),
    { pool: srcPosition.address, amount },
    { pool: destPool.address },
  );
}

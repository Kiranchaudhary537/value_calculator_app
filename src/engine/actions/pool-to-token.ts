import { ApiEndpoints } from "../../api/endpoints";
import { ActionContext, ActionResult, Position } from "../../config/types";
import { getSuitablePoolForAction } from "../../selectors/pool-selector";
import { getSuitableTokenForAction } from "../../selectors/token-selector";
import {
  buildBaseTxRequest,
  buildPositionPayload,
  createSelectorContext,
  executeBuildTx,
  getAmountForDestPool,
  getPoolLabel,
  getPositionAmount,
  skipped,
  withSourceDetails,
} from "./shared";

export async function executePoolToToken(
  ctx: ActionContext,
  api: ApiEndpoints,
): Promise<ActionResult> {
  const srcCtx = createSelectorContext(ctx, "poolToToken", true);
  const position = (await getSuitablePoolForAction(
    srcCtx,
    api,
  )) as Position | null;
  if (!position) return skipped(`no position found for ${ctx.config.account}`);

  const destCtx = withSourceDetails(srcCtx, { pool: position });
  const token = await getSuitableTokenForAction(destCtx, api);
  const poolDetails = await api.getPoolDetails(
    ctx.scenario.provider,
    ctx.config.chainId,
    position.address,
  );
  if (!token) return skipped("no destination token found");

  const sourceAmount = getPositionAmount(position);
  const amount = getAmountForDestPool(sourceAmount, poolDetails);

  return executeBuildTx(
    api,
    {
      ...buildBaseTxRequest(ctx),
      srcToken: position.address,
      destToken: token.contract,
      amount,
      positionDetails: buildPositionPayload(position),
    },
    "poolToToken",
    getPoolLabel(position),
    token.symbol,
    { pool: position.address, amount },
    { token: token.symbol },
  );
}

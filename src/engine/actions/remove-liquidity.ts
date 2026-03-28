import { ApiEndpoints } from "../../api/endpoints";
import {
  ActionContext,
  ActionResult,
  DzapAction,
  Position,
} from "../../config/types";
import { getSuitablePoolForAction } from "../../selectors/pool-selector";
import { getSuitableTokenForAction } from "../../selectors/token-selector";
import {
  buildBaseTxRequest,
  buildPositionPayload,
  createSelectorContext,
  executeBuildTx,
  getPoolLabel,
  getPositionAmount,
  randomInt,
  skipped,
  withSourceDetails,
} from "./shared";

export async function executeRemoveLiquidity(
  ctx: ActionContext,
  api: ApiEndpoints,
  isFull: boolean,
): Promise<ActionResult> {
  const action: DzapAction = isFull
    ? "removeLiquidityFull"
    : "removeLiquidityPartial";

  const srcCtx = createSelectorContext(ctx, action, true);
  const position = (await getSuitablePoolForAction(
    srcCtx,
    api,
  )) as Position | null;
  if (!position) return skipped("no position found");

  const destCtx = withSourceDetails(srcCtx, { pool: position });
  const token = await getSuitableTokenForAction(destCtx, api);
  if (!token) return skipped("no destination token found");

  const posAmount = BigInt(getPositionAmount(position));
  let amount: bigint;
  if (isFull) {
    amount = posAmount;
  } else {
    const percent = randomInt(30, 100);
    amount = (posAmount * BigInt(percent)) / 100n;
  }

  return executeBuildTx(
    api,
    {
      ...buildBaseTxRequest(ctx),
      srcToken: position.address,
      destToken: token.contract,
      amount: amount.toString(),
      positionDetails: buildPositionPayload(position),
    },
    action,
    getPoolLabel(position),
    token.symbol,
    { pool: position.address, amount: amount.toString() },
    { token: token.symbol },
  );
}

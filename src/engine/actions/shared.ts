import { ApiEndpoints } from "../../api/endpoints";
import {
  ActionContext,
  ActionResult,
  ApiError,
  BuildTxRequest,
  BuildTxResponse,
  DzapAction,
  Pool,
  PoolDetails,
  Position,
  SelectorContext,
} from "../../config/types";
import { getLogger } from "../../utils/logger";
import { V3Utils } from "../../utils/v3-utils";

export function createSelectorContext(
  ctx: ActionContext,
  action: DzapAction,
  isSource: boolean,
  providerOverride?: string,
): SelectorContext {
  return {
    chainId: ctx.config.chainId,
    account: ctx.config.account,
    action,
    isSource,
    slippage: ctx.config.slippage,
    provider: providerOverride || ctx.scenario.provider,
  };
}

export function withSourceDetails(
  base: SelectorContext,
  details: SelectorContext["sourceDetails"],
): SelectorContext {
  return { ...base, isSource: false, sourceDetails: details };
}

export function withDestDetails(
  base: SelectorContext,
  details: SelectorContext["destinationDetails"],
): SelectorContext {
  return { ...base, destinationDetails: details };
}

export async function fetchPoolDetailsPayload(
  api: ApiEndpoints,
  provider: string,
  chainId: number,
  poolAddress: string,
): Promise<{
  poolDetails: PoolDetails;
  payload: BuildTxRequest["poolDetails"];
}> {
  const poolDetails = await api.getPoolDetails(provider, chainId, poolAddress);
  const payload: BuildTxRequest["poolDetails"] = {
    metadata: poolDetails.metadata,
  };
  if (poolDetails.slot0) {
    const ticks = V3Utils.getTickRange(poolDetails);
    payload.lowerTick = ticks.lowerTick;
    payload.upperTick = ticks.upperTick;
  }
  return { poolDetails, payload };
}

export function buildBaseTxRequest(
  ctx: ActionContext,
): Pick<
  BuildTxRequest,
  | "srcChainId"
  | "destChainId"
  | "account"
  | "recipient"
  | "slippage"
  | "estimateGas"
> {
  return {
    srcChainId: ctx.config.chainId,
    destChainId: ctx.config.chainId,
    account: ctx.config.account,
    recipient: ctx.config.recipient || ctx.config.account,
    slippage: ctx.config.slippage,
    estimateGas: true,
  };
}

export function calculateTokenAmount(
  balance: string | undefined,
  amountPercent: number,
): bigint {
  return (BigInt(balance || "0") * BigInt(amountPercent)) / 100n;
}

export function skipped(message: string): ActionResult {
  return { status: "skipped", error: { message, category: "SKIPPED" } };
}

export async function executeBuildTx(
  api: ApiEndpoints,
  body: BuildTxRequest,
  actionLabel: string,
  sourceLabel: string,
  destLabel: string,
  sourceDetails: ActionResult["sourceDetails"],
  destinationDetails: ActionResult["destinationDetails"],
): Promise<ActionResult> {
  const logger = getLogger();
  try {
    const buildResponse: BuildTxResponse = await api.buildTx(body);
    logger.verbose(`[PASS] ${actionLabel}: ${sourceLabel} → ${destLabel}`);
    return {
      status: "passed",
      buildTxResponse: buildResponse,
      sourceDetails,
      destinationDetails,
    };
  } catch (err: unknown) {
    const apiErr =
      err instanceof ApiError ? err : new ApiError(0, (err as Error).message);
    logger.error(
      `[FAIL] ${actionLabel}: ${sourceLabel} → ${destLabel}: ${apiErr.message}`,
    );
    return {
      status: "failed",
      sourceDetails,
      destinationDetails,
      error: { message: apiErr.apiMessage, category: "BUILD_FAILED" },
    };
  }
}

export function getPoolLabel(pool: Pool | Position): string {
  return pool.name || pool.address;
}

export function getPositionAmount(position: Position): string {
  return position.amount || "0";
}

export function isV3Pool(poolDetails: PoolDetails): boolean {
  return !!poolDetails.slot0;
}

export function isV3Metadata(metadata?: Record<string, unknown>): boolean {
  return metadata?.type === "v3";
}

/**
 * For position→pool actions: v3 dest expects '0' (protocol reads position on-chain),
 * v2 dest expects the actual source amount.
 */
export function getAmountForDestPool(
  sourceAmount: string,
  destPoolDetails: PoolDetails,
): string {
  return isV3Pool(destPoolDetails) ? "0" : sourceAmount;
}

export function buildPositionPayload(
  position: Position,
): BuildTxRequest["positionDetails"] | undefined {
  if (position.nftDetails?.id) {
    return { nftId: position.nftDetails.id };
  }
  return undefined;
}

export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

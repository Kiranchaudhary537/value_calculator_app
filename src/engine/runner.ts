import { ApiClient } from "../api/client";
import { ApiEndpoints } from "../api/endpoints";
import { Cache } from "../cache/cache";
import {
  ActionContext,
  ActionResult,
  ApiError,
  DZapTestConfig,
  ScenarioResult,
} from "../config/types";
import { ChainsConfig } from "../service/chain";
import { getLogger, Logger } from "../utils/logger";
import { executeIncreaseLiquidity } from "./actions/increase-liquidity";
import { executeMigrateProvider } from "./actions/migrate-provider";
import { executePoolToPool } from "./actions/pool-to-pool";
import { executePoolToToken } from "./actions/pool-to-token";
import { executeRemoveLiquidity } from "./actions/remove-liquidity";
import { executeTokenToPool } from "./actions/token-to-pool";
import { buildScenarios } from "./scenario-builder";

async function prefetchData(
  config: DZapTestConfig,
  api: ApiEndpoints,
  logger: Logger,
): Promise<void> {
  const fetches: Promise<unknown>[] = [
    api.getTokens(config.chainId),
    api.getBalanceOf(config.chainId, config.account),
  ];

  for (const provider of config.providers) {
    fetches.push(api.getPools(provider, config.chainId));
    fetches.push(api.getPositions(provider, config.chainId, config.account));
  }

  const results = await Promise.allSettled(fetches);
  const failed = results.filter((r) => r.status === "rejected");
  if (failed.length > 0) {
    logger.verbose(
      `Prefetch: ${results.length - failed.length}/${results.length} succeeded (${failed.length} failed)`,
    );
  } else {
    logger.verbose(`Prefetch: all ${results.length} requests cached`);
  }
}

async function executeAction(
  ctx: ActionContext,
  api: ApiEndpoints,
): Promise<ActionResult> {
  switch (ctx.scenario.action) {
    case "tokenToPool":
      return executeTokenToPool(ctx, api);
    case "poolToToken":
      return executePoolToToken(ctx, api);
    case "poolToPool":
      return executePoolToPool(ctx, api);
    case "removeLiquidityPartial":
      return executeRemoveLiquidity(ctx, api, false);
    case "removeLiquidityFull":
      return executeRemoveLiquidity(ctx, api, true);
    case "increaseLiquidity":
      return executeIncreaseLiquidity(ctx, api);
    case "migrateProviderAToB":
      return executeMigrateProvider(ctx, api);
    default:
      return {
        status: "skipped",
        error: {
          message: `Unknown action: ${ctx.scenario.action}`,
          category: "SKIPPED",
        },
      };
  }
}

export async function runTests(
  config: DZapTestConfig,
): Promise<ScenarioResult[]> {
  const logger = getLogger();
  const cache = new Cache();
  const apiKey = process.env.API_KEY || undefined;
  const client = new ApiClient(
    config.env,
    apiKey,
    config.timeout,
    config.logCurl,
  );
  const api = new ApiEndpoints(client, cache);

  await ChainsConfig.getInstance().initialize(api);

  logger.summary("Prefetching tokens, balances, pools, and positions...");
  await prefetchData(config, api, logger);

  const scenarios = buildScenarios(config);
  const results: ScenarioResult[] = [];

  logger.summary(
    `\nRunning ${scenarios.length} scenarios (${config.mode} mode) on chain ${config.chainId}...\n`,
  );

  for (const scenario of scenarios) {
    const startTime = Date.now();
    logger.verbose(`--- ${scenario.scenarioId} ---`);

    const ctx: ActionContext = { config, scenario };

    try {
      const result = await executeAction(ctx, api);
      const durationMs = Date.now() - startTime;

      results.push({
        scenarioId: scenario.scenarioId,
        chainId: scenario.chainId,
        provider: scenario.provider,
        action: scenario.action,
        status: result.status,
        durationMs,
        sourceDetails: result.sourceDetails,
        destinationDetails: result.destinationDetails,
        error: result.error,
      });

      // Invalidate cache after successful tx execution
      if (result.status === "passed" && result.txHash && config.executeTx) {
        api.invalidateUserData();
      }
    } catch (err: unknown) {
      const durationMs = Date.now() - startTime;
      const message =
        err instanceof ApiError ? err.apiMessage : (err as Error).message;
      logger.error(`[FATAL] ${scenario.scenarioId}: ${message}`);
      results.push({
        scenarioId: scenario.scenarioId,
        chainId: scenario.chainId,
        provider: scenario.provider,
        action: scenario.action,
        status: "failed",
        durationMs,
        error: { message, category: "API_ERROR" },
      });
    }
  }

  return results;
}

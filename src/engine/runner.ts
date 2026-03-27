import { DZapTestConfig, ScenarioResult, ActionContext, ActionResult, Scenario, ApiError } from '../config/types';
import { ApiClient } from '../api/client';
import { ApiEndpoints } from '../api/endpoints';
import { Cache } from '../cache/cache';
import { buildScenarios } from './scenario-builder';
import { executeTokenToPool } from './actions/token-to-pool';
import { executePoolToToken } from './actions/pool-to-token';
import { executePoolToPool } from './actions/pool-to-pool';
import { executeRemoveLiquidity } from './actions/remove-liquidity';
import { executeIncreaseLiquidity } from './actions/increase-liquidity';
import { executeMigrateProvider } from './actions/migrate-provider';
import { getLogger } from '../utils/logger';

async function executeAction(
  ctx: ActionContext,
  api: ApiEndpoints
): Promise<ActionResult> {
  switch (ctx.scenario.action) {
    case 'tokenToPool':
      return executeTokenToPool(ctx, api);
    case 'poolToToken':
      return executePoolToToken(ctx, api);
    case 'poolToPool':
      return executePoolToPool(ctx, api);
    case 'removeLiquidityPartial':
      return executeRemoveLiquidity(ctx, api, false);
    case 'removeLiquidityFull':
      return executeRemoveLiquidity(ctx, api, true);
    case 'increaseLiquidity':
      return executeIncreaseLiquidity(ctx, api);
    case 'migrateProviderAToB':
      return executeMigrateProvider(ctx, api);
    default:
      return {
        status: 'skipped',
        error: { message: `Unknown action: ${ctx.scenario.action}`, category: 'SKIPPED' },
      };
  }
}

export async function runTests(config: DZapTestConfig): Promise<ScenarioResult[]> {
  const logger = getLogger();
  const cache = new Cache();
  const apiKey = process.env.API_KEY || 'dzap_cfffee2bad0a1c209a433cadee348c55';
  const client = new ApiClient(config.env, apiKey, config.timeout, config.logCurl);
  const api = new ApiEndpoints(client, cache);

  const scenarios = buildScenarios(config);
  const results: ScenarioResult[] = [];

  logger.summary(`\nRunning ${scenarios.length} scenarios (${config.mode} mode) on chain ${config.chainId}...\n`);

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
      if (result.status === 'passed' && result.txHash && config.executeTx) {
        api.invalidateUserData();
      }
    } catch (err: unknown) {
      const durationMs = Date.now() - startTime;
      const message = err instanceof ApiError ? err.apiMessage : (err as Error).message;
      logger.error(`[FATAL] ${scenario.scenarioId}: ${message}`);
      results.push({
        scenarioId: scenario.scenarioId,
        chainId: scenario.chainId,
        provider: scenario.provider,
        action: scenario.action,
        status: 'failed',
        durationMs,
        error: { message, category: 'API_ERROR' },
      });
    }
  }

  return results;
}

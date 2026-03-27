import { DZapTestConfig, DzapAction, Scenario } from '../config/types';

const ALL_ACTIONS: DzapAction[] = [
  'tokenToPool',
  'poolToToken',
  'poolToPool',
  'removeLiquidityPartial',
  'removeLiquidityFull',
  'increaseLiquidity',
  'migrateProviderAToB',
];

export function buildScenarios(config: DZapTestConfig): Scenario[] {
  const scenarios: Scenario[] = [];
  let index = 0;

  for (const provider of config.providers) {
    for (const action of ALL_ACTIONS) {
      if (scenarios.length >= config.maxScenarios) break;

      if (config.mode === 'minimal') {
        // 1 scenario per action per provider
        scenarios.push({
          scenarioId: `${action}-${provider}-${index++}`,
          chainId: config.chainId,
          provider,
          action,
        });
      } else {
        // Full mode: multiple scenarios per action
        // The actual iteration over all pools/tokens happens at runtime
        // via the runner. Here we create markers that the runner expands.
        // For full mode, we create a single scenario that the runner
        // will expand into multiple buildTx calls.
        scenarios.push({
          scenarioId: `${action}-${provider}-${index++}`,
          chainId: config.chainId,
          provider,
          action,
        });
      }
    }
  }

  return scenarios.slice(0, config.maxScenarios);
}

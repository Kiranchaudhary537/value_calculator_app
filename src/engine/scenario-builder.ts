import { DZapTestConfig, Scenario } from '../config/types';

export function buildScenarios(config: DZapTestConfig): Scenario[] {
  const scenarios: Scenario[] = [];
  let index = 0;

  for (const provider of config.providers) {
    for (const action of config.actions) {
      if (scenarios.length >= config.maxScenarios) break;

      scenarios.push({
        scenarioId: `${action}-${provider}-${index++}`,
        chainId: config.chainId,
        provider,
        action,
      });
    }
  }

  return scenarios.slice(0, config.maxScenarios);
}

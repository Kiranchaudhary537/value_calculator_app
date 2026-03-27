import { DZapTestConfig, ALL_ACTIONS } from './types';

export const DEFAULT_CONFIG: Omit<DZapTestConfig, 'chainId' | 'providers' | 'account'> = {
  env: 'staging',
  mode: 'minimal',
  actions: ALL_ACTIONS,
  executeTx: false,
  maxScenarios: 250,
  slippage: 1,
  amountPercent: 1,
  timeout: 30000,
  logLevel: 'verbose',
  logCurl: true,
};

import * as dotenv from 'dotenv';
dotenv.config();

import { DZapTestConfig, Env } from './config/types';
import { DEFAULT_CONFIG } from './config/defaults';
import { initLogger } from './utils/logger';
import { runTests } from './engine/runner';
import { generateReport } from './report/reporter';

export async function run(userConfig: Partial<DZapTestConfig> & Pick<DZapTestConfig, 'chainId' | 'providers' | 'account'>): Promise<void> {
  const config: DZapTestConfig = {
    ...DEFAULT_CONFIG,
    ...userConfig,
    recipient: userConfig.recipient || userConfig.account,
  };

  if (config.env === 'production' && !process.env.ALLOW_PRODUCTION) {
    throw new Error(
      'Production runs require ALLOW_PRODUCTION=true environment variable. ' +
      'Set it explicitly to confirm you intend to test against production.'
    );
  }

  initLogger(config.logLevel, config.logCurl);

  const results = await runTests(config);
  generateReport(results, config);
}

if (require.main === module) {
  const env = (process.env.NODE_ENV || 'staging') as Env;
  run({
    env,
    chainId: 42161,
    providers: ['raydium'],
    account: '0x46b24b781f9Ac1344e594A313671e5CDb1459646',
    mode: 'minimal',
  }).catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
}

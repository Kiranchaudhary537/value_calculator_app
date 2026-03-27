import * as dotenv from 'dotenv';
dotenv.config();

import { Command } from 'commander';
import { run } from './index';
import { Env, Mode, LogLevel } from './config/types';

const program = new Command();

program
  .name('dzap-testkit')
  .description('E2E testing kit for DZap Zap operations')
  .requiredOption('-c, --chain-id <number>', 'Chain ID to test', (v) => parseInt(v, 10))
  .requiredOption('-p, --providers <items>', 'Comma-separated providers', (v) => v.split(','))
  .requiredOption('-a, --account <address>', 'Account address')
  .option('-e, --env <env>', 'Environment (staging|production|development)', 'staging')
  .option('-m, --mode <mode>', 'Mode (minimal|full)', 'minimal')
  .option('-r, --recipient <address>', 'Recipient address (defaults to account)')
  .option('--execute-tx', 'Execute transactions (requires private key)', false)
  .option('--private-key <key>', 'Private key for tx execution')
  .option('--max-scenarios <number>', 'Max scenarios to run', (v) => parseInt(v, 10), 250)
  .option('--slippage <number>', 'Slippage tolerance', (v) => parseFloat(v), 1)
  .option('--amount-percent <number>', 'Percent of balance to use', (v) => parseInt(v, 10), 1)
  .option('--timeout <number>', 'API timeout in ms', (v) => parseInt(v, 10), 30000)
  .option('--log-level <level>', 'Log level (silent|summary|verbose)', 'verbose')
  .option('--no-log-curl', 'Disable curl logging')
  .action(async (opts) => {
    await run({
      env: opts.env as Env,
      chainId: opts.chainId,
      providers: opts.providers,
      account: opts.account,
      recipient: opts.recipient,
      mode: opts.mode as Mode,
      executeTx: opts.executeTx,
      privateKey: opts.privateKey,
      maxScenarios: opts.maxScenarios,
      slippage: opts.slippage,
      amountPercent: opts.amountPercent,
      timeout: opts.timeout,
      logLevel: opts.logLevel as LogLevel,
      logCurl: opts.logCurl,
    });
  });

program.parse();

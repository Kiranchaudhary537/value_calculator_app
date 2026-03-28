import * as dotenv from 'dotenv';
dotenv.config();

import { Command } from 'commander';
import { input, select, confirm, number } from '@inquirer/prompts';
import { run } from './index';
import { DZapTestConfig, DzapAction, ALL_ACTIONS, Env, Mode, LogLevel } from './config/types';
import { checkbox } from '@inquirer/prompts';

async function interactiveMode(): Promise<Partial<DZapTestConfig> & Pick<DZapTestConfig, 'chainId' | 'providers' | 'account'>> {
  const env = await select<Env>({
    message: 'Environment:',
    choices: [
      { name: 'staging', value: 'staging' },
      { name: 'production', value: 'production' },
      { name: 'development', value: 'development' },
    ],
    default: 'staging',
  });

  const chainIdStr = await input({
    message: 'Chain ID:',
    validate: (v) => /^\d+$/.test(v) || 'Must be a number',
  });

  const providersStr = await input({
    message: 'Providers (comma-separated):',
    validate: (v) => v.trim().length > 0 || 'At least one provider required',
  });

  const account = await input({
    message: 'Account address:',
    validate: (v) => v.trim().length > 0 || 'Account required',
  });

  const actions = await checkbox<DzapAction>({
    message: 'Actions to run (space to toggle, enter to confirm):',
    choices: ALL_ACTIONS.map(a => ({ name: a, value: a, checked: true })),
  });

  const mode = await select<Mode>({
    message: 'Mode:',
    choices: [
      { name: 'minimal — 1 scenario per action', value: 'minimal' },
      { name: 'full — all pools/tokens covered', value: 'full' },
    ],
    default: 'minimal',
  });

  const maxScenarios = await number({
    message: 'Max scenarios:',
    default: 250,
  });

  const slippage = await number({
    message: 'Slippage (%):',
    default: 1,
  });

  const logLevel = await select<LogLevel>({
    message: 'Log level:',
    choices: [
      { name: 'verbose', value: 'verbose' },
      { name: 'summary', value: 'summary' },
      { name: 'silent', value: 'silent' },
    ],
    default: 'verbose',
  });

  return {
    env,
    chainId: parseInt(chainIdStr, 10),
    providers: providersStr.split(',').map(s => s.trim()),
    account: account.trim(),
    actions: actions.length > 0 ? actions : ALL_ACTIONS,
    mode,
    maxScenarios: maxScenarios || 250,
    slippage: slippage || 1,
    logLevel,
  };
}

async function confirmProductionRun(): Promise<boolean> {
  console.log('\n⚠️  WARNING: You are about to run tests against PRODUCTION.\n');
  return confirm({
    message: 'Are you sure you want to continue?',
    default: false,
  });
}

const program = new Command();

program
  .name('dzap-testkit')
  .description('E2E testing kit for DZap Zap operations')
  .option('-i, --interactive', 'Run in interactive mode')
  .option('-c, --chain-id <number>', 'Chain ID to test', (v) => parseInt(v, 10))
  .option('-p, --providers <items>', 'Comma-separated providers', (v) => v.split(','))
  .option('-a, --account <address>', 'Account address')
  .option('-e, --env <env>', 'Environment (staging|production|development)', 'staging')
  .option('-m, --mode <mode>', 'Mode (minimal|full)', 'minimal')
  .option('--actions <items>', 'Comma-separated actions to run (default: all)', (v: string) => {
    const actions = v.split(',').map(s => s.trim()).filter(Boolean);
    const invalid = actions.filter(a => !(ALL_ACTIONS as readonly string[]).includes(a));
    if (invalid.length > 0) {
      console.error(`\nInvalid action(s): ${invalid.join(', ')}`);
      console.error(`Valid actions: ${ALL_ACTIONS.join(', ')}\n`);
      process.exit(1);
    }
    return actions as DzapAction[];
  })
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
    let config: Partial<DZapTestConfig> & Pick<DZapTestConfig, 'chainId' | 'providers' | 'account'>;

    if (opts.interactive || (!opts.chainId && !opts.providers && !opts.account)) {
      config = await interactiveMode();
    } else {
      if (!opts.chainId || !opts.providers || !opts.account) {
        console.error('Error: --chain-id, --providers, and --account are required (or use --interactive)');
        process.exit(1);
      }
      config = {
        env: opts.env as Env,
        chainId: opts.chainId,
        providers: opts.providers,
        account: opts.account,
        recipient: opts.recipient,
        mode: opts.mode as Mode,
        actions: opts.actions || ALL_ACTIONS,
        executeTx: opts.executeTx,
        privateKey: opts.privateKey,
        maxScenarios: opts.maxScenarios,
        slippage: opts.slippage,
        amountPercent: opts.amountPercent,
        timeout: opts.timeout,
        logLevel: opts.logLevel as LogLevel,
        logCurl: opts.logCurl,
      };
    }

    if (config.env === 'production') {
      const proceed = await confirmProductionRun();
      if (!proceed) {
        console.log('Aborted.');
        process.exit(0);
      }
    }

    await run(config);
  });

program.parseAsync().catch((err) => {
  console.error('Error:', err.message || err);
  process.exit(1);
});

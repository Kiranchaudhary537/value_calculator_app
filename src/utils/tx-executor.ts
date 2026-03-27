import { getLogger } from './logger';

export async function executeTx(
  txData: any,
  chainId: number,
  privateKey: string
): Promise<{ txHash: string }> {
  const logger = getLogger();
  logger.error('[TX_EXECUTOR] executeTx is not yet implemented. Set executeTx: false.');
  throw new Error('Transaction execution not yet implemented');
}

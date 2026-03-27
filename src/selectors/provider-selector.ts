import { SelectorContext } from '../config/types';
import { ApiEndpoints } from '../api/endpoints';
import { getLogger } from '../utils/logger';

export async function getSuitableProviderForAction(
  ctx: SelectorContext,
  api: ApiEndpoints,
  excludeProvider?: string
): Promise<string | null> {
  const logger = getLogger();
  const providersData = await api.getZapProviders();

  // providersData format may vary — extract provider names that support this chainId
  // For now, assume it returns an array or object of providers
  let providers: string[] = [];
  if (Array.isArray(providersData)) {
    providers = providersData.map((p: any) => p.name || p.id || p);
  } else if (providersData?.data) {
    providers = Array.isArray(providersData.data)
      ? providersData.data.map((p: any) => p.name || p.id || p)
      : Object.keys(providersData.data);
  }

  // Exclude source provider for migration
  if (excludeProvider) {
    providers = providers.filter(p => p !== excludeProvider);
  }

  if (providers.length === 0) {
    logger.skip(
      `${ctx.action}-${ctx.provider}`,
      `no suitable provider found for migration on chain ${ctx.chainId}`
    );
    return null;
  }

  return providers[Math.floor(Math.random() * providers.length)];
}

import { SelectorContext, ProviderInfo, ZapApiResponse } from '../config/types';
import { ApiEndpoints } from '../api/endpoints';
import { getLogger } from '../utils/logger';

function extractProviderNames(providersData: ProviderInfo[] | ZapApiResponse<ProviderInfo[]>): string[] {
  if (Array.isArray(providersData)) {
    return providersData.map(p => {
      if (typeof p === 'string') return p;
      return p.name || p.id || '';
    }).filter(Boolean);
  }
  if (providersData && 'data' in providersData && Array.isArray(providersData.data)) {
    return providersData.data.map(p => {
      if (typeof p === 'string') return p;
      return p.name || p.id || '';
    }).filter(Boolean);
  }
  return [];
}

export async function getSuitableProviderForAction(
  ctx: SelectorContext,
  api: ApiEndpoints,
  excludeProvider?: string
): Promise<string | null> {
  const logger = getLogger();
  const providersData = await api.getZapProviders();

  let providers = extractProviderNames(providersData);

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

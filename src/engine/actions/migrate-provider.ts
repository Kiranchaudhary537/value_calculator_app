import { ActionContext, ActionResult, Position } from '../../config/types';
import { ApiEndpoints } from '../../api/endpoints';
import { getSuitablePoolForAction } from '../../selectors/pool-selector';
import { getSuitableProviderForAction } from '../../selectors/provider-selector';
import {
  createSelectorContext, withSourceDetails, fetchPoolDetailsPayload,
  buildBaseTxRequest, skipped, executeBuildTx, getPoolLabel, getPositionAmount,
} from './shared';

export async function executeMigrateProvider(
  ctx: ActionContext,
  api: ApiEndpoints
): Promise<ActionResult> {
  const sourceProvider = ctx.scenario.provider;

  const provCtx = createSelectorContext(ctx, 'migrateProviderAToB', false);
  const destProvider = await getSuitableProviderForAction(provCtx, api, sourceProvider);
  if (!destProvider) return skipped('no alternative provider for migration');

  const srcCtx = createSelectorContext(ctx, 'migrateProviderAToB', true);
  const srcPosition = await getSuitablePoolForAction(srcCtx, api) as Position | null;
  if (!srcPosition) return skipped(`no position on ${sourceProvider}`);

  const destCtx = withSourceDetails(
    createSelectorContext(ctx, 'migrateProviderAToB', false, destProvider),
    { pool: srcPosition, provider: sourceProvider }
  );
  const destPool = await getSuitablePoolForAction(destCtx, api);
  if (!destPool) return skipped(`no pool on ${destProvider}`);

  const { payload } = await fetchPoolDetailsPayload(api, destProvider, ctx.config.chainId, destPool.address);

  return executeBuildTx(api, {
    ...buildBaseTxRequest(ctx),
    srcToken: srcPosition.address,
    destToken: destPool.address,
    amount: getPositionAmount(srcPosition),
    poolDetails: payload,
  }, 'migrate', `${sourceProvider}/${getPoolLabel(srcPosition)}`, `${destProvider}/${getPoolLabel(destPool)}`,
    { pool: srcPosition.address },
    { pool: destPool.address }
  );
}

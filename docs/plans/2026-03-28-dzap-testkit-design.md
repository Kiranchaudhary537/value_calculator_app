# DZapTestKit — Design Document

**Date:** 2026-03-28
**Scope:** Zap-only, same-chain, v1
**Future:** Swap/Bridge, Cross-chain, SDK integration

---

## Overview

End-to-end testing kit for DZap's Zap operations. Config-driven, runs scenarios against staging/production/dev APIs, reports what passed, failed (with API error messages), and skipped (with reasons).

## Decisions

- **Zap only** for v1. Core endpoints are supporting data only.
- **Same-chain only**. `crossChain` deferred.
- **Pure API calls** — no SDK for now. SDK layer can be added later.
- **Build + Execute** — `executeTx` flag. Build-only is default, execute is opt-in.
- **Sequential execution** — no parallelism for v1.
- **No retry** except single retry on 429 with 2s delay.
- **Error messages** come straight from API response.
- **Skip != failure** — no suitable source/dest logs reason and moves on.

## Config

```typescript
interface DZapTestConfig {
  env: 'staging' | 'production' | 'development';
  chainId: number;
  providers: string[];
  account: string;
  recipient?: string;             // defaults to account
  mode: 'minimal' | 'full';
  executeTx: boolean;             // default: false
  privateKey?: string;            // required if executeTx: true
  maxScenarios: number;           // default: 250
  slippage: number;               // default: 1
  amountPercent: number;          // % of balance to use, default: 1
  timeout: number;                // per API call ms, default: 30000
  logLevel: 'silent' | 'summary' | 'verbose';
  logCurl: boolean;               // default: true
}
```

## Action Types

```typescript
type DzapAction =
  | 'tokenToPool'
  | 'poolToToken'
  | 'poolToPool'
  | 'removeLiquidityPartial'
  | 'removeLiquidityFull'
  | 'increaseLiquidity'
  | 'migrateProviderAToB';
```

## Result Types

```typescript
interface ScenarioResult {
  scenarioId: string;
  chainId: number;
  provider: string;
  action: DzapAction;
  status: 'passed' | 'failed' | 'skipped';
  durationMs: number;
  sourceDetails?: { token?: string; amount?: string; pool?: string };
  destinationDetails?: { token?: string; amount?: string; pool?: string };
  error?: { message: string; category: 'API_ERROR' | 'BUILD_FAILED' | 'TX_FAILED' | 'VERIFICATION_FAILED' | 'SKIPPED' };
}
```

## URLs

```
staging:
  core: https://staging.dzap.io/v1
  zap:  https://zaps.dzap.io/v1
production:
  core: https://api.dzap.io/v1
  zap:  https://zap.dzap.io/v1
development:
  core: http://localhost:8080/v1
  zap:  http://localhost:8081/v1
```

## API Endpoints

### Core (supporting data)

| Endpoint | Method | Params | Notes |
|---|---|---|---|
| `/token/tokens` | GET | `chainId` | Token list without balances |
| `/token/tokens` | GET | `chainId, account, source` | Token list WITH balances (getBalanceOf) |
| `/token/stables` | GET | `chainId?` | All stables or per-chain |
| `/chains` | GET | — | All supported chains |

### Zap

| Endpoint | Method | Params | Notes |
|---|---|---|---|
| `/config/providers` | GET | — | All zap providers |
| `/config/chains` | GET | — | Zap-supported chains |
| `/pools` | GET | `provider, chainId, limit, offset` | Pool list |
| `/pool/details` | GET | `provider, chainId, address` | Pool detail + slot0/metadata |
| `/user/positions` | GET | `provider, chainId, account` | User's positions |
| `/buildTx` | POST | body (see below) | Build zap transaction |
| `/status` | GET | `txnHash, chainId` | Tx execution status |

### buildTx Request Body

```typescript
interface BuildTxRequest {
  srcToken: string;           // token address or pool address
  srcChainId: number;
  destToken: string;          // token address or pool address
  destChainId: number;
  account: string;
  recipient: string;
  slippage: number;
  amount?: string;
  estimateGas?: boolean;
  permit?: string;
  positionDetails?: {
    nftId?: string;
  };
  poolDetails?: {
    lowerTick?: number;
    upperTick?: number;
    metadata?: object;
  };
}
```

## File Structure

```
src/
  index.ts                      # Programmatic entry
  cli.ts                        # CLI entry
  config/
    defaults.ts                 # Default config values
    urls.ts                     # URL resolver by env
    types.ts                    # All shared types/interfaces
  api/
    client.ts                   # Axios wrapper (timeout, api-key, curl log, 429 delay)
    endpoints.ts                # One function per endpoint
  cache/
    cache.ts                    # In-memory cache, bypass + invalidate
  engine/
    runner.ts                   # Sequential scenario executor
    scenario-builder.ts         # Generates scenarios from config (minimal/full)
    actions/
      token-to-pool.ts
      pool-to-token.ts
      pool-to-pool.ts
      remove-liquidity.ts       # Both partial & full
      increase-liquidity.ts
      migrate-provider.ts
  selectors/
    token-selector.ts           # getSuitableTokenForAction
    pool-selector.ts            # getSuitablePoolForAction
    provider-selector.ts        # getSuitableProviderForAction
  utils/
    v3-utils.ts                 # V3 tick/price class (full range for v1)
    tx-executor.ts              # Sign + send (EVM/SVM), executeTx only
    logger.ts                   # Console + file, curl printing
  report/
    reporter.ts                 # JSON + text report generator
```

## Selectors

All selectors receive full context:

```typescript
interface SelectorContext {
  chainId: number;
  account: string;
  action: DzapAction;
  isSource: boolean;
  slippage: number;
  provider: string;
  sourceDetails?: { token?: Token; pool?: Pool; provider?: string };
  destinationDetails?: { token?: Token; pool?: Pool; provider?: string };
}
```

### Token Selection Priority
1. Stables (USDC, USDT, DAI, USDC.e, USDT.e, etc.)
2. Native / Wrapped tokens
3. Random (pick 5, return 1)
- **Source**: must have balance > 0 (uses getBalanceOf)
- **Destination**: any token (uses getTokens, no account)

### Pool Selection Priority
1. Stable pairs
2. Native / Wrapped pairs
3. Random (pick 5, return 1)
- **Source**: must have position (uses getPositions)
- **Destination**: any pool (uses getPools + getPoolDetails)

### Provider Selection
- Uses getZapProviders, filtered by chainId
- For migration: excludes source provider

### On null return → skip with logged reason

## Scenario Generation

### Minimal Mode (per provider)
| Action | Source | Destination |
|---|---|---|
| tokenToPool | 1 random token | 1 random pool |
| poolToToken | 1 random pool | 1 random token |
| poolToPool | 1 random pool | 1 random pool |
| removeLiqPartial | 1 random pool | 1 random token |
| removeLiqFull | 1 random pool | 1 random token |
| increaseLiquidity | 1 random token | 1 random pool |
| migrateAToB | 1 pool (provA) | 1 pool (provB) |

### Full Mode (per provider)
| Action | Source | Destination |
|---|---|---|
| tokenToPool | random token | ALL pools |
| poolToToken | ALL pools | random token |
| poolToPool | ALL src → random dest + random src → ALL dest |
| removeLiqPartial | ALL pools | random token |
| removeLiqFull | ALL pools | random token |
| increaseLiquidity | ALL tokens | random pool |
| migrateAToB | ALL pools (provA) | random pool (provB) |

Capped at `maxScenarios` total.

## Cache

- **Default**: use cached value
- **Bypass**: skip cache for this call (for verification reads), stored value untouched
- **Invalidate**: clear positions + balances after successful tx execution
- Key format: `endpoint:chainId:provider:account`

## Action Handler Flow

All actions follow same pattern:
1. Select source (token or pool via selectors)
2. Select destination (pool or token via selectors)
3. If null → skip with reason
4. Get pool details if destination is pool (need metadata/slot0)
5. Build request params (amount, poolDetails with ticks, etc.)
6. Call `/buildTx` with `estimateGas: true`
7. Validate response
8. If `executeTx` → sign, send, poll `/status`
9. If `executeTx` → verify state change, invalidate cache
10. Return result

### V3 Pools
- v1: full range ticks from `pool.slot0.minTick` / `pool.slot0.maxTick`
- V3Utils class ready for dynamic tick logic later

## Reporter

Outputs:
1. **JSON**: `reports/report-{timestamp}.json` — full results + config
2. **Text**: `reports/report-{timestamp}.txt` — formatted report
3. **Console**: summary always printed (even in silent mode)

Console format:
```
══════════════════════════════════════════════
  DZapTestKit Report — staging / chainId: 42161
  Mode: minimal | 2026-03-28 12:00:00
══════════════════════════════════════════════
  ✓ 38 passed   ✗ 4 failed   ○ 3 skipped   Total: 45
  Duration: 62.0s
──────────────────────────────────────────────
FAILURES:
  ✗ poolToToken-raydium-1
    Action:  poolToToken
    Provider: raydium
    Source:  pool AS5MV3ear4NZ... (USDS/USDC)
    Dest:   token 0xaf88d065... (USDC)
    Error:  Insufficient funds for rent
    Duration: 1.2s
SKIPPED:
  ○ poolToPool-raydium-2
    Reason: no positions found for account 0x46b2...
──────────────────────────────────────────────
Report saved: reports/report-{timestamp}.json
Report saved: reports/report-{timestamp}.txt
══════════════════════════════════════════════
```

## Environment Variables

```
NODE_ENV=staging|production|development
x-api-key=dzap_cfffee2bad0a1c209a433cadee348c55
EVM_PRIVATE_KEY=       # optional, for executeTx
SVM_PRIVATE_KEY=       # optional, for executeTx
LOG_CURL=true          # default
```

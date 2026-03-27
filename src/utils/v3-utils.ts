import { PoolDetails } from '../config/types';

const STABLE_SYMBOLS = ['usdc', 'usdt', 'usdt0', 'dai', 'usdc.e', 'usdt.e', 'dai.e', 'usd₮0'];

type PoolCategory = 'allStable' | 'mixed' | 'volatile';

export class V3Utils {
  static getMinTick(pool: PoolDetails): number {
    if (!pool.slot0) {
      throw new Error(`Pool ${pool.address} has no slot0 data`);
    }
    return pool.slot0.minTick;
  }

  static getMaxTick(pool: PoolDetails): number {
    if (!pool.slot0) {
      throw new Error(`Pool ${pool.address} has no slot0 data`);
    }
    return pool.slot0.maxTick;
  }

  static classifyPool(pool: PoolDetails): PoolCategory {
    const tokens = pool.underlyingTokens || [];
    if (tokens.length === 0) return 'volatile';

    const stableCount = tokens.filter(t =>
      STABLE_SYMBOLS.includes(t.symbol.toLowerCase())
    ).length;

    if (stableCount === tokens.length) return 'allStable';
    if (stableCount > 0) return 'mixed';
    return 'volatile';
  }

  static getRangePercent(pool: PoolDetails): number {
    const category = this.classifyPool(pool);
    switch (category) {
      case 'allStable': return 1;
      case 'mixed': return 2.5;
      case 'volatile': return 5;
    }
  }

  static getTickRange(pool: PoolDetails): { lowerTick: number; upperTick: number } {
    if (!pool.slot0) {
      throw new Error(`Pool ${pool.address} has no slot0 data`);
    }

    const { tick, tickSpacing, minTick, maxTick } = pool.slot0;
    const rangePercent = this.getRangePercent(pool);

    const totalRange = maxTick - minTick;
    const halfRange = Math.floor((totalRange * rangePercent) / 100 / 2);

    const rawLower = tick - halfRange;
    const rawUpper = tick + halfRange;

    const lowerTick = Math.max(
      this.roundToTickSpacing(rawLower, tickSpacing, 'down'),
      minTick
    );
    const upperTick = Math.min(
      this.roundToTickSpacing(rawUpper, tickSpacing, 'up'),
      maxTick
    );

    return { lowerTick, upperTick };
  }

  static getFullRange(pool: PoolDetails): { lowerTick: number; upperTick: number } {
    return {
      lowerTick: this.getMinTick(pool),
      upperTick: this.getMaxTick(pool),
    };
  }

  private static roundToTickSpacing(tick: number, tickSpacing: number, direction: 'up' | 'down'): number {
    if (tickSpacing === 0) return tick;
    if (direction === 'down') {
      return Math.floor(tick / tickSpacing) * tickSpacing;
    }
    return Math.ceil(tick / tickSpacing) * tickSpacing;
  }
}

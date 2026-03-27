import { PoolDetails } from '../config/types';

export class V3Utils {
  /**
   * Get full range ticks from pool's slot0.
   * v1: always uses full range.
   */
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

  /**
   * Get tick range for buildTx poolDetails.
   * v1: full range. Future: dynamic range calculations.
   */
  static getTickRange(pool: PoolDetails): { lowerTick: number; upperTick: number } {
    return {
      lowerTick: this.getMinTick(pool),
      upperTick: this.getMaxTick(pool),
    };
  }
}

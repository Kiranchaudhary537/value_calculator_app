import { FinancialData, ValuationAssumptions, ValuationResult } from './types';

export class DividendDiscountModel {
  /**
   * Calculates intrinsic value using the Gordon Growth Model for dividends
   * P_0 = D_1 / (r - g)
   * Where D_1 = expected dividend next year, r = cost of equity, g = dividend growth rate
   */
  static evaluate(
    financials: FinancialData,
    assumptions: ValuationAssumptions
  ): ValuationResult | undefined {
    // Return undefined if the company doesn't pay dividends or lacks the data
    if (!financials.dividendsPerShare || !assumptions.costOfEquity || !assumptions.dividendGrowthRate) {
      return undefined;
    }

    const currentDividend = financials.dividendsPerShare;
    const costOfEquity = assumptions.costOfEquity;
    const dividendGrowthRate = assumptions.dividendGrowthRate;

    // Handle edge case where growth rate >= cost of equity
    if (dividendGrowthRate >= costOfEquity) {
      // DDM breaks down here mathematically
      return {
        modelName: 'Dividend Discount Model (DDM)',
        intrinsicValuePerShare: 0,
        currentPrice: financials.currentPrice,
        upside: 0,
        assumptionsUsed: assumptions,
        details: {
          error: "Dividend Growth Rate must be less than Cost of Equity for the Gordon Growth Model to work."
        }
      };
    }

    const nextYearDividend = currentDividend * (1 + dividendGrowthRate);
    const intrinsicValuePerShare = nextYearDividend / (costOfEquity - dividendGrowthRate);
    const upside = (intrinsicValuePerShare - financials.currentPrice) / financials.currentPrice;

    return {
      modelName: 'Dividend Discount Model (DDM)',
      intrinsicValuePerShare,
      currentPrice: financials.currentPrice,
      upside,
      assumptionsUsed: assumptions,
      details: {
        currentDividend,
        nextYearDividend,
        costOfEquity,
        dividendGrowthRate
      }
    };
  }
}

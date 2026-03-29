import { FinancialData, ValuationAssumptions, ValuationResult } from './types';

export class ComparablesModel {
  /**
   * Calculates intrinsic value using P/E ratio and EV/EBITDA multiples
   */
  static evaluate(
    financials: FinancialData,
    targetPeRatio: number = 15,
    targetEvEbitda: number = 10
  ): ValuationResult {
    // P/E Valuation
    let peValuePerShare = 0;
    if (financials.eps && financials.peRatio) {
      peValuePerShare = financials.eps * targetPeRatio;
    } else {
      // Calculate EPS if not provided
      const netIncome = financials.ebit * (1 - financials.taxRate);
      const eps = netIncome / financials.sharesOutstanding;
      peValuePerShare = eps * targetPeRatio;
    }

    // EV/EBITDA Valuation
    const targetEnterpriseValue = financials.ebit + financials.depreciation * targetEvEbitda; // Simplified EBITDA as EBIT + D
    const targetEquityValue = targetEnterpriseValue + financials.cashAndEquivalents - financials.totalDebt;
    const evEbitdaValuePerShare = targetEquityValue / financials.sharesOutstanding;

    // Average the two multiples for a blended valuation
    const intrinsicValuePerShare = (peValuePerShare + evEbitdaValuePerShare) / 2;
    const upside = (intrinsicValuePerShare - financials.currentPrice) / financials.currentPrice;

    return {
      modelName: 'Comparable Company Analysis',
      intrinsicValuePerShare,
      currentPrice: financials.currentPrice,
      upside,
      details: {
        peValuePerShare,
        evEbitdaValuePerShare,
        targetPeRatio,
        targetEvEbitda
      }
    };
  }
}

import { FinancialData, ValuationAssumptions, ValuationResult } from './types';

export class DCFModel {
  /**
   * Calculates Free Cash Flow for the firm (FCFF)
   * Formula: EBIT * (1 - Tax Rate) + D&A - CapEx - Change in NWC
   */
  static calculateFCFF(
    revenue: number,
    margin: number,
    taxRate: number,
    dnaPercent: number,
    capexPercent: number,
    nwcPercent: number
  ): number {
    const ebit = revenue * margin;
    const nopat = ebit * (1 - taxRate); // Net Operating Profit After Tax
    const dna = revenue * dnaPercent;
    const capex = revenue * capexPercent;
    const nwc = revenue * nwcPercent;

    return nopat + dna - capex - nwc;
  }

  /**
   * Runs the DCF calculation over a 5-year projection period + Terminal Value
   */
  static evaluate(
    financials: FinancialData,
    assumptions: ValuationAssumptions,
    projectionYears: number = 5
  ): ValuationResult {
    let currentRevenue = financials.revenue;
    const fcfs: number[] = [];
    const presentValues: number[] = [];
    let cumulativePV = 0;

    // Project out cash flows
    for (let year = 1; year <= projectionYears; year++) {
      // Apply growth
      currentRevenue *= (1 + assumptions.revenueGrowthRate);

      const fcf = this.calculateFCFF(
        currentRevenue,
        assumptions.operatingMargin,
        assumptions.taxRate,
        assumptions.dnAAsPercentOfRevenue,
        assumptions.capexAsPercentOfRevenue,
        assumptions.nwcAsPercentOfRevenue
      );

      fcfs.push(fcf);

      // Discount to present value
      const discountFactor = Math.pow(1 + assumptions.discountRateWACC, year);
      const pv = fcf / discountFactor;
      presentValues.push(pv);
      cumulativePV += pv;
    }

    // Calculate Terminal Value (Gordon Growth Model)
    // TV = FCF_n * (1 + g) / (WACC - g)
    const terminalYearFCF = fcfs[fcfs.length - 1];
    const terminalValue = (terminalYearFCF * (1 + assumptions.terminalGrowthRate)) /
                          (assumptions.discountRateWACC - assumptions.terminalGrowthRate);

    // Discount TV to present value
    const pvOfTerminalValue = terminalValue / Math.pow(1 + assumptions.discountRateWACC, projectionYears);

    // Enterprise Value
    const enterpriseValue = cumulativePV + pvOfTerminalValue;

    // Equity Value = Enterprise Value + Cash - Debt
    const equityValue = enterpriseValue + financials.cashAndEquivalents - financials.totalDebt;

    // Value Per Share
    const intrinsicValuePerShare = equityValue / financials.sharesOutstanding;

    // Upside / Downside
    const upside = (intrinsicValuePerShare - financials.currentPrice) / financials.currentPrice;

    return {
      modelName: 'Discounted Cash Flow (DCF)',
      intrinsicValuePerShare,
      currentPrice: financials.currentPrice,
      upside,
      assumptionsUsed: assumptions,
      details: {
        projectedRevenues: fcfs.map((_, i) => financials.revenue * Math.pow(1 + assumptions.revenueGrowthRate, i + 1)),
        fcfs,
        presentValues,
        cumulativePV,
        terminalValue,
        pvOfTerminalValue,
        enterpriseValue,
        equityValue
      }
    };
  }
}

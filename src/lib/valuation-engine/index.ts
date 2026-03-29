import { FinancialData, ValuationAssumptions, CompanyValuation, Scenario } from './types';
import { DCFModel } from './dcf';
import { ComparablesModel } from './comparables';
import { DividendDiscountModel } from './ddm';

export class ValuationEngine {
  /**
   * Generates Best, Base, and Worst case scenarios automatically
   */
  static generateScenarios(baseAssumptions: ValuationAssumptions): { best: Scenario; base: Scenario; worst: Scenario } {
    return {
      best: {
        name: 'Best',
        assumptions: {
          ...baseAssumptions,
          revenueGrowthRate: baseAssumptions.revenueGrowthRate * 1.5,
          operatingMargin: baseAssumptions.operatingMargin * 1.2,
          discountRateWACC: baseAssumptions.discountRateWACC * 0.9,
          terminalGrowthRate: baseAssumptions.terminalGrowthRate * 1.2,
          capexAsPercentOfRevenue: baseAssumptions.capexAsPercentOfRevenue * 0.9,
          dnAAsPercentOfRevenue: baseAssumptions.dnAAsPercentOfRevenue * 0.9,
          nwcAsPercentOfRevenue: baseAssumptions.nwcAsPercentOfRevenue * 0.9,
        }
      },
      base: {
        name: 'Base',
        assumptions: { ...baseAssumptions }
      },
      worst: {
        name: 'Worst',
        assumptions: {
          ...baseAssumptions,
          revenueGrowthRate: baseAssumptions.revenueGrowthRate * 0.5,
          operatingMargin: baseAssumptions.operatingMargin * 0.8,
          discountRateWACC: baseAssumptions.discountRateWACC * 1.2,
          terminalGrowthRate: baseAssumptions.terminalGrowthRate * 0.5,
          capexAsPercentOfRevenue: baseAssumptions.capexAsPercentOfRevenue * 1.2,
          dnAAsPercentOfRevenue: baseAssumptions.dnAAsPercentOfRevenue * 1.2,
          nwcAsPercentOfRevenue: baseAssumptions.nwcAsPercentOfRevenue * 1.2,
        }
      }
    };
  }

  /**
   * Run the full valuation engine for a company across all models and scenarios
   */
  static evaluateCompany(
    companyName: string,
    ticker: string,
    financials: FinancialData,
    baseAssumptions: ValuationAssumptions
  ): CompanyValuation {
    const scenarios = this.generateScenarios(baseAssumptions);

    // Calculate Current/Base Valuation
    const dcfBase = DCFModel.evaluate(financials, baseAssumptions);
    const ddmBase = DividendDiscountModel.evaluate(financials, baseAssumptions);
    const comparables = ComparablesModel.evaluate(financials);

    // Calculate Scenarios
    const dcfBest = DCFModel.evaluate(financials, scenarios.best.assumptions);
    const ddmBest = DividendDiscountModel.evaluate(financials, scenarios.best.assumptions);

    const dcfWorst = DCFModel.evaluate(financials, scenarios.worst.assumptions);
    const ddmWorst = DividendDiscountModel.evaluate(financials, scenarios.worst.assumptions);

    return {
      companyName,
      ticker,
      financialData: financials,
      results: {
        dcf: dcfBase,
        ddm: ddmBase,
        comparables
      },
      scenarios: {
        best: {
          dcf: dcfBest,
          ddm: ddmBest
        },
        base: {
          dcf: dcfBase,
          ddm: ddmBase
        },
        worst: {
          dcf: dcfWorst,
          ddm: ddmWorst
        }
      }
    };
  }

  /**
   * Generate Sensitivity Table Data (WACC vs Growth Rate)
   * This varies the WACC and Revenue Growth rate around the base assumptions
   */
  static generateSensitivityAnalysis(
    financials: FinancialData,
    baseAssumptions: ValuationAssumptions,
    steps: number = 5
  ) {
    const growthRates = [];
    const waccRates = [];

    // Create 5 steps (-2, -1, 0, 1, 2) around the base
    for (let i = -Math.floor(steps/2); i <= Math.floor(steps/2); i++) {
      growthRates.push(baseAssumptions.revenueGrowthRate + (i * 0.01)); // vary by 1% steps
      waccRates.push(baseAssumptions.discountRateWACC + (i * 0.005)); // vary by 0.5% steps
    }

    const matrix: any[] = [];

    for (const wacc of waccRates) {
      const row: any = { wacc: wacc };
      for (const growth of growthRates) {
        const testAssumptions = {
          ...baseAssumptions,
          revenueGrowthRate: growth,
          discountRateWACC: wacc
        };
        const result = DCFModel.evaluate(financials, testAssumptions);
        row[`growth_${growth.toFixed(3)}`] = result.intrinsicValuePerShare;
      }
      matrix.push(row);
    }

    return {
      growthRates,
      waccRates,
      matrix
    };
  }
}

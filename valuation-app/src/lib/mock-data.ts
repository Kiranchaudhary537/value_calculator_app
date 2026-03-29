import { FinancialData, ValuationAssumptions } from '@/lib/valuation-engine/types';

export interface CompanyProfile {
  name: string;
  ticker: string;
  sector: string;
  industry: string;
  description: string;
  financialData: FinancialData;
  defaultAssumptions: ValuationAssumptions;
  historicalData: {
    year: number;
    revenue: number;
    netIncome: number;
    eps: number;
  }[];
}

export const mockCompanies: Record<string, CompanyProfile> = {
  AAPL: {
    name: 'Apple Inc.',
    ticker: 'AAPL',
    sector: 'Technology',
    industry: 'Consumer Electronics',
    description: 'Apple designs, manufactures, and markets smartphones, personal computers, tablets, wearables, and accessories worldwide.',
    financialData: {
      revenue: 383285000000, // 383B
      ebit: 114301000000, // 114B
      taxRate: 0.16,
      depreciation: 11519000000, // 11.5B
      capex: 10959000000, // 10.9B
      netWorkingCapitalChange: -5000000000, // Negative NWC change
      sharesOutstanding: 15550000000, // 15.55B shares
      currentPrice: 175.50,
      cashAndEquivalents: 61555000000, // 61.5B
      totalDebt: 111088000000, // 111B
      dividendsPerShare: 0.96,
      eps: 6.13,
      peRatio: 28.6,
      evEbitda: 22.4,
    },
    defaultAssumptions: {
      revenueGrowthRate: 0.05, // 5% growth
      operatingMargin: 0.30, // 30% margin
      taxRate: 0.16,
      discountRateWACC: 0.09, // 9% WACC
      terminalGrowthRate: 0.025, // 2.5% terminal growth
      capexAsPercentOfRevenue: 0.03, // 3% of revenue
      dnAAsPercentOfRevenue: 0.03, // 3% of revenue
      nwcAsPercentOfRevenue: -0.01, // -1% of revenue
      dividendGrowthRate: 0.04, // 4% dividend growth
      costOfEquity: 0.08, // 8% cost of equity
    },
    historicalData: [
      { year: 2019, revenue: 260174000000, netIncome: 55256000000, eps: 2.97 },
      { year: 2020, revenue: 274515000000, netIncome: 57411000000, eps: 3.28 },
      { year: 2021, revenue: 365817000000, netIncome: 94680000000, eps: 5.61 },
      { year: 2022, revenue: 394328000000, netIncome: 99803000000, eps: 6.11 },
      { year: 2023, revenue: 383285000000, netIncome: 96995000000, eps: 6.13 },
    ]
  },
  MSFT: {
    name: 'Microsoft Corporation',
    ticker: 'MSFT',
    sector: 'Technology',
    industry: 'Software—Infrastructure',
    description: 'Microsoft develops, licenses, and supports software, services, devices, and solutions worldwide.',
    financialData: {
      revenue: 211915000000, // 211B
      ebit: 88523000000, // 88.5B
      taxRate: 0.19,
      depreciation: 13800000000, // 13.8B
      capex: 28100000000, // 28.1B
      netWorkingCapitalChange: 2000000000,
      sharesOutstanding: 7430000000, // 7.43B shares
      currentPrice: 420.00,
      cashAndEquivalents: 111262000000, // 111B
      totalDebt: 79900000000, // 79.9B
      dividendsPerShare: 2.72,
      eps: 11.06,
      peRatio: 38.0,
      evEbitda: 25.1,
    },
    defaultAssumptions: {
      revenueGrowthRate: 0.12, // 12% growth
      operatingMargin: 0.42, // 42% margin
      taxRate: 0.19,
      discountRateWACC: 0.085, // 8.5% WACC
      terminalGrowthRate: 0.03, // 3% terminal growth
      capexAsPercentOfRevenue: 0.13, // 13% of revenue
      dnAAsPercentOfRevenue: 0.065, // 6.5% of revenue
      nwcAsPercentOfRevenue: 0.01, // 1% of revenue
      dividendGrowthRate: 0.10, // 10% dividend growth
      costOfEquity: 0.09, // 9% cost of equity
    },
    historicalData: [
      { year: 2019, revenue: 125843000000, netIncome: 39240000000, eps: 5.06 },
      { year: 2020, revenue: 143015000000, netIncome: 44281000000, eps: 5.76 },
      { year: 2021, revenue: 168088000000, netIncome: 61271000000, eps: 8.05 },
      { year: 2022, revenue: 198270000000, netIncome: 72738000000, eps: 9.65 },
      { year: 2023, revenue: 211915000000, netIncome: 72361000000, eps: 9.68 }, // Based on FY23
    ]
  },
  TSLA: {
    name: 'Tesla, Inc.',
    ticker: 'TSLA',
    sector: 'Consumer Cyclical',
    industry: 'Auto Manufacturers',
    description: 'Tesla designs, develops, manufactures, leases, and sells electric vehicles, and energy generation and storage systems in the United States, China, and internationally.',
    financialData: {
      revenue: 96773000000, // 96.7B
      ebit: 8891000000, // 8.89B
      taxRate: 0.10, // Lower effective tax rate
      depreciation: 4667000000, // 4.6B
      capex: 8899000000, // 8.89B
      netWorkingCapitalChange: 1500000000,
      sharesOutstanding: 3180000000, // 3.18B shares
      currentPrice: 170.00,
      cashAndEquivalents: 29094000000, // 29B
      totalDebt: 9573000000, // 9.5B
      dividendsPerShare: 0, // No dividends
      eps: 4.30,
      peRatio: 39.5,
      evEbitda: 28.0,
    },
    defaultAssumptions: {
      revenueGrowthRate: 0.18, // 18% growth
      operatingMargin: 0.10, // 10% margin
      taxRate: 0.10,
      discountRateWACC: 0.11, // 11% WACC (higher risk)
      terminalGrowthRate: 0.03, // 3% terminal growth
      capexAsPercentOfRevenue: 0.09, // 9% of revenue
      dnAAsPercentOfRevenue: 0.048, // 4.8% of revenue
      nwcAsPercentOfRevenue: 0.02, // 2% of revenue
      dividendGrowthRate: 0,
      costOfEquity: 0.12,
    },
    historicalData: [
      { year: 2019, revenue: 24578000000, netIncome: -862000000, eps: -0.33 },
      { year: 2020, revenue: 31536000000, netIncome: 721000000, eps: 0.21 },
      { year: 2021, revenue: 53823000000, netIncome: 5519000000, eps: 1.63 },
      { year: 2022, revenue: 81462000000, netIncome: 12556000000, eps: 3.62 },
      { year: 2023, revenue: 96773000000, netIncome: 14997000000, eps: 4.30 },
    ]
  }
};

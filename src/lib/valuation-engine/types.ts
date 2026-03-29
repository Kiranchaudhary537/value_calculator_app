export interface FinancialData {
  revenue: number;
  ebit: number;
  taxRate: number; // 0.0 to 1.0
  depreciation: number;
  capex: number;
  netWorkingCapitalChange: number;
  sharesOutstanding: number;
  currentPrice: number;
  cashAndEquivalents: number;
  totalDebt: number;
  dividendsPerShare?: number;
  eps?: number;
  peRatio?: number;
  evEbitda?: number;
}

export interface ValuationAssumptions {
  revenueGrowthRate: number; // e.g. 0.05 for 5%
  operatingMargin: number; // e.g. 0.20 for 20%
  taxRate: number;
  discountRateWACC: number; // e.g. 0.10 for 10%
  terminalGrowthRate: number; // e.g. 0.025 for 2.5%
  capexAsPercentOfRevenue: number;
  dnAAsPercentOfRevenue: number; // Depreciation & Amortization
  nwcAsPercentOfRevenue: number; // Net Working Capital
  // For DDM
  dividendGrowthRate?: number;
  costOfEquity?: number;
}

export interface Scenario {
  name: 'Best' | 'Base' | 'Worst';
  assumptions: ValuationAssumptions;
}

export interface ValuationResult {
  modelName: string;
  intrinsicValuePerShare: number;
  currentPrice: number;
  upside: number; // Percentage, e.g., 0.15 for 15% upside
  assumptionsUsed?: ValuationAssumptions;
  details?: Record<string, any>;
}

export interface CompanyValuation {
  companyName: string;
  ticker: string;
  financialData: FinancialData;
  results: {
    dcf: ValuationResult;
    ddm?: ValuationResult;
    comparables?: ValuationResult;
  };
  scenarios: {
    best: { dcf: ValuationResult; ddm?: ValuationResult };
    base: { dcf: ValuationResult; ddm?: ValuationResult };
    worst: { dcf: ValuationResult; ddm?: ValuationResult };
  };
}

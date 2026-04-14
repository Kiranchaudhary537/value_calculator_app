import { NextRequest, NextResponse } from 'next/server';
import NodeCache from 'node-cache';
import { CompanyProfile } from '@/lib/mock-data';

// Import and instantiate yahooFinance singleton
import yahooFinanceModule from 'yahoo-finance2';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const YFClass = (yahooFinanceModule as any).default || yahooFinanceModule;
// Under node/nextjs, default is the constructor of the class
const yahooFinance = typeof YFClass === 'function' ? new YFClass({ suppressNotices: ['yahooSurvey'] }) : YFClass;

// Initialize cache with a TTL of 1 day (86400 seconds)
const cache = new NodeCache({ stdTTL: 86400 });

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ ticker: string }> }
) {
  const resolvedParams = await params;
  const ticker = resolvedParams.ticker.toUpperCase();

  // 1. Check if the ticker is already in cache
  const cachedData = cache.get<CompanyProfile>(ticker);
  if (cachedData) {
    return NextResponse.json(cachedData);
  }

  try {
    // 2. Fetch live data using yahoo-finance2
    // Fetch multiple modules in parallel (actually quoteSummary fetches all at once)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const quote: any = await yahooFinance.quote(ticker);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let quoteSummary: any = null;
    try {
      quoteSummary = await yahooFinance.quoteSummary(ticker, {
        modules: [
          'summaryProfile',
          'financialData',
          'defaultKeyStatistics',
          'price'
        ]
      });
    } catch (e) {
      console.warn("Could not fetch quote summary for", ticker, e);
    }

    if (!quote || !quoteSummary) {
      throw new Error("Missing vital quote or summary data.");
    }

    const fd = quoteSummary.financialData || {};
    const ks = quoteSummary.defaultKeyStatistics || {};
    const pr = quoteSummary.price || {};
    const prof = quoteSummary.summaryProfile || {};

    const currentPrice = pr.regularMarketPrice || quote.regularMarketPrice || 0;
    const sharesOutstanding = ks.sharesOutstanding || quote.sharesOutstanding || 0;
    const eps = fd.revenuePerShare && fd.profitMargins ? (fd.revenuePerShare * fd.profitMargins) : (quote.epsTrailingTwelveMonths || 0);

    // Map financial data
    const revenue = fd.totalRevenue || 0;
    const ebitda = fd.ebitda || 0;
    // Approximation: EBIT = EBITDA * 0.9 (assuming 10% D&A) if not directly available
    const ebit = ebitda ? ebitda * 0.9 : revenue * 0.15;
    const depreciation = ebitda ? ebitda * 0.1 : revenue * 0.05;
    const capex = fd.freeCashflow && fd.operatingCashflow ? (fd.operatingCashflow - fd.freeCashflow) : revenue * 0.05;
    const taxRate = 0.21; // Standard corporate tax rate assumption
    const netWorkingCapitalChange = revenue * 0.01; // Approximation

    const dividendsPerShare = quote.dividendRate || 0;
    const peRatio = eps > 0 ? currentPrice / eps : 0;
    const evEbitda = ks.enterpriseToEbitda || 0;

    const financialData = {
      revenue,
      ebit,
      taxRate,
      depreciation,
      capex,
      netWorkingCapitalChange,
      sharesOutstanding,
      currentPrice,
      cashAndEquivalents: fd.totalCash || 0,
      totalDebt: fd.totalDebt || 0,
      dividendsPerShare,
      eps,
      peRatio,
      evEbitda,
    };

    // Calculate dynamic assumptions based on current margins and growth
    // Fallbacks provided if real data is 0 or missing
    const revGrowthRate = fd.revenueGrowth || 0.05;
    const operatingMargin = revenue > 0 ? (ebit / revenue) : 0.20;

    // For DDM, if dividend > 0, we can assume a dividend growth rate
    const dividendGrowthRate = dividendsPerShare > 0 ? 0.03 : 0;

    const defaultAssumptions = {
      revenueGrowthRate: Math.max(Math.min(revGrowthRate, 0.30), 0.02), // Cap between 2% and 30%
      operatingMargin: Math.max(Math.min(operatingMargin, 0.50), 0.05), // Cap between 5% and 50%
      taxRate: 0.21,
      discountRateWACC: 0.09, // Standard assumption
      terminalGrowthRate: 0.025, // 2.5% terminal growth
      capexAsPercentOfRevenue: revenue > 0 ? (capex / revenue) : 0.05,
      dnAAsPercentOfRevenue: revenue > 0 ? (depreciation / revenue) : 0.05,
      nwcAsPercentOfRevenue: 0.01,
      dividendGrowthRate,
      costOfEquity: 0.08,
    };

    // Generate some mock historical data (since YAHOO api historical financials are spotty or require multiple calls)
    // We'll project backwards based on current revenue and assumed growth
    const currentYear = new Date().getFullYear();
    const historicalData = [];
    let histRev = revenue;
    let histEps = eps;
    let histNetIncome = eps * sharesOutstanding;

    for (let i = 0; i < 5; i++) {
      const year = currentYear - i;
      historicalData.unshift({
        year,
        revenue: histRev,
        netIncome: histNetIncome,
        eps: histEps
      });
      // De-grow for previous year
      histRev = histRev / (1 + revGrowthRate);
      histEps = histEps / (1 + revGrowthRate);
      histNetIncome = histNetIncome / (1 + revGrowthRate);
    }

    const companyProfile: CompanyProfile = {
      name: quote.longName || quote.shortName || ticker,
      ticker: ticker,
      sector: prof.sector || 'Unknown Sector',
      industry: prof.industry || 'Unknown Industry',
      description: prof.longBusinessSummary || `Profile for ${ticker}`,
      financialData,
      defaultAssumptions,
      historicalData
    };

    // 3. Cache the generated profile
    cache.set(ticker, companyProfile);

    return NextResponse.json(companyProfile);
  } catch (error) {
    console.error("Error fetching company data:", error);
    return NextResponse.json(
      { error: `Company data for ${ticker} not found or failed to fetch.` },
      { status: 404 }
    );
  }
}

import { CompanyProfile } from '@/lib/mock-data';
import { CompanyValuation, ValuationAssumptions } from '@/lib/valuation-engine/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ValuationEngine } from '@/lib/valuation-engine';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  ReferenceLine
} from 'recharts';

interface ValuationTabProps {
  profile: CompanyProfile;
  valuation: CompanyValuation;
  assumptions: ValuationAssumptions;
}

export function ValuationTab({ profile, valuation, assumptions }: ValuationTabProps) {
  const currentPrice = profile.financialData.currentPrice;

  // Generate sensitivity matrix data
  const sensitivityData = ValuationEngine.generateSensitivityAnalysis(
    profile.financialData,
    assumptions,
    5
  );

  const formatCurrency = (value: number) => {
    return `$${value.toFixed(2)}`;
  };

  const renderValuationCard = (title: string, result: any, description: string) => {
    if (!result) return null;

    const intrinsicValue = result.intrinsicValuePerShare;
    const isUndervalued = intrinsicValue > currentPrice;
    const upsideDownside = Math.abs((intrinsicValue - currentPrice) / currentPrice) * 100;

    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold mb-2">${intrinsicValue.toFixed(2)}</div>
          <p className="text-sm">
            {isUndervalued ? (
              <span className="text-green-600 font-medium">
                {upsideDownside.toFixed(2)}% Undervalued
              </span>
            ) : (
              <span className="text-red-600 font-medium">
                {upsideDownside.toFixed(2)}% Overvalued
              </span>
            )}
          </p>
        </CardContent>
      </Card>
    );
  };

  // Prepare chart data for Scenario Analysis (Bar Chart)
  const scenarioChartData = [
    { name: 'Worst Case', IntrinsicValue: valuation.scenarios.worst.dcf.intrinsicValuePerShare },
    { name: 'Base Case', IntrinsicValue: valuation.scenarios.base.dcf.intrinsicValuePerShare },
    { name: 'Best Case', IntrinsicValue: valuation.scenarios.best.dcf.intrinsicValuePerShare }
  ];

  // Prepare chart data for Projected Revenue vs FCF (Line Chart)
  const dcfDetails = valuation.results.dcf.details;
  const projectionChartData = dcfDetails ? dcfDetails.projectedRevenues.map((rev: number, i: number) => ({
    year: `Year ${i + 1}`,
    Revenue: rev / 1e9, // Convert to Billions
    FCF: dcfDetails.fcfs[i] / 1e9
  })) : [];

  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {renderValuationCard(
          "DCF Model",
          valuation.results.dcf,
          "Discounted Free Cash Flow"
        )}
        {renderValuationCard(
          "Comparables Model",
          valuation.results.comparables,
          "P/E and EV/EBITDA Blend"
        )}
        {renderValuationCard(
          "Dividend Discount Model",
          valuation.results.ddm,
          "Gordon Growth Model (DDM)"
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scenario Analysis Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Scenario Valuation Distribution</CardTitle>
            <CardDescription>Intrinsic value distribution across DCF scenarios</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={scenarioChartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis tickFormatter={(val) => `$${val}`} />
                  <Tooltip formatter={(val: any) => [`$${Number(val).toFixed(2)}`, 'Value']} />
                  <ReferenceLine y={currentPrice} stroke="red" strokeDasharray="3 3" label={{ position: 'top', value: `Current Price: $${currentPrice}` }} />
                  <Bar dataKey="IntrinsicValue" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Projected Financials Line Chart */}
        <Card>
          <CardHeader>
            <CardTitle>5-Year Cash Flow Projection</CardTitle>
            <CardDescription>Projected Revenue and Free Cash Flow (in Billions)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={projectionChartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip formatter={(val: any) => [`$${Number(val).toFixed(2)}B`, '']} />
                  <Legend />
                  <Line type="monotone" dataKey="Revenue" stroke="#10b981" strokeWidth={2} />
                  <Line type="monotone" dataKey="FCF" stroke="#3b82f6" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Scenario Summary (DCF)</CardTitle>
          <CardDescription>Intrinsic value range based on different assumption scenarios</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Scenario</TableHead>
                <TableHead>Intrinsic Value</TableHead>
                <TableHead>Margin of Safety</TableHead>
                <TableHead>Key Growth</TableHead>
                <TableHead>Key WACC</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {['worst', 'base', 'best'].map((scenarioName) => {
                const s = valuation.scenarios[scenarioName as keyof typeof valuation.scenarios];
                const dcf = s.dcf;
                const isUndervalued = dcf.intrinsicValuePerShare > currentPrice;
                const margin = ((dcf.intrinsicValuePerShare - currentPrice) / currentPrice) * 100;

                return (
                  <TableRow key={scenarioName}>
                    <TableCell className="font-medium capitalize">{scenarioName} Case</TableCell>
                    <TableCell className="font-bold">${dcf.intrinsicValuePerShare.toFixed(2)}</TableCell>
                    <TableCell className={isUndervalued ? 'text-green-600' : 'text-red-600'}>
                      {margin > 0 ? '+' : ''}{margin.toFixed(2)}%
                    </TableCell>
                    <TableCell>{(dcf.assumptionsUsed!.revenueGrowthRate * 100).toFixed(1)}%</TableCell>
                    <TableCell>{(dcf.assumptionsUsed!.discountRateWACC * 100).toFixed(1)}%</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Sensitivity Analysis Matrix */}
      <Card>
        <CardHeader>
          <CardTitle>Sensitivity Analysis: WACC vs Revenue Growth</CardTitle>
          <CardDescription>How the base intrinsic value changes as you tweak WACC and Revenue Growth rates.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="bg-muted">WACC \ Growth →</TableHead>
                  {sensitivityData.growthRates.map((growth) => (
                    <TableHead key={growth} className="text-center font-bold">
                      {(growth * 100).toFixed(1)}%
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {sensitivityData.matrix.map((row) => (
                  <TableRow key={row.wacc}>
                    <TableCell className="font-bold bg-muted border-r">
                      {(row.wacc * 100).toFixed(1)}%
                    </TableCell>
                    {sensitivityData.growthRates.map((growth) => {
                      const val = row[`growth_${growth.toFixed(3)}`];
                      const isUndervalued = val > currentPrice;
                      const cellClass = val === valuation.results.dcf.intrinsicValuePerShare ? "bg-primary/10 font-bold border-2 border-primary" : "";
                      return (
                        <TableCell key={growth} className={`text-center ${isUndervalued ? 'text-green-600' : 'text-red-600'} ${cellClass}`}>
                          ${val.toFixed(2)}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="mt-4 text-xs text-muted-foreground flex items-center justify-between">
            <div className="flex space-x-4">
              <span className="flex items-center"><span className="w-3 h-3 rounded-full bg-green-500 mr-2"></span>Undervalued vs Current Price (${currentPrice.toFixed(2)})</span>
              <span className="flex items-center"><span className="w-3 h-3 rounded-full bg-red-500 mr-2"></span>Overvalued vs Current Price</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

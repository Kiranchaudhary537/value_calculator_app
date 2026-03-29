import { CompanyProfile } from '@/lib/mock-data';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface FinancialsTabProps {
  profile: CompanyProfile;
}

export function FinancialsTab({ profile }: FinancialsTabProps) {
  const formatCurrency = (value: number) => {
    if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
    return `$${value.toFixed(2)}`;
  };

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Income Statement (TTM)</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Metric</TableHead>
                <TableHead className="text-right">Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">Total Revenue</TableCell>
                <TableCell className="text-right">{formatCurrency(profile.financialData.revenue)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">EBIT (Operating Income)</TableCell>
                <TableCell className="text-right">{formatCurrency(profile.financialData.ebit)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Tax Rate</TableCell>
                <TableCell className="text-right">{(profile.financialData.taxRate * 100).toFixed(1)}%</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Depreciation & Amortization</TableCell>
                <TableCell className="text-right">{formatCurrency(profile.financialData.depreciation)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">EPS</TableCell>
                <TableCell className="text-right">${profile.financialData.eps?.toFixed(2) || 'N/A'}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Balance Sheet & Cash Flow</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">Cash & Equivalents</TableCell>
                  <TableCell className="text-right">{formatCurrency(profile.financialData.cashAndEquivalents)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Total Debt</TableCell>
                  <TableCell className="text-right">{formatCurrency(profile.financialData.totalDebt)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Capital Expenditures (CapEx)</TableCell>
                  <TableCell className="text-right">{formatCurrency(profile.financialData.capex)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Net Working Capital Change</TableCell>
                  <TableCell className="text-right">{formatCurrency(profile.financialData.netWorkingCapitalChange)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Dividends per Share</TableCell>
                  <TableCell className="text-right">${profile.financialData.dividendsPerShare?.toFixed(2) || 'N/A'}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Historical Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Year</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">Net Income</TableHead>
                  <TableHead className="text-right">EPS</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profile.historicalData.map((data) => (
                  <TableRow key={data.year}>
                    <TableCell className="font-medium">{data.year}</TableCell>
                    <TableCell className="text-right">{formatCurrency(data.revenue)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(data.netIncome)}</TableCell>
                    <TableCell className="text-right">${data.eps.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

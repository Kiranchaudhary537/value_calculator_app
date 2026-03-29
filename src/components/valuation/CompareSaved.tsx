import { CompanyValuation } from '@/lib/valuation-engine/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface CompareSavedProps {
  savedValuations: Record<string, CompanyValuation>;
  onLoadCompany: (ticker: string) => void;
}

export function CompareSaved({ savedValuations, onLoadCompany }: CompareSavedProps) {
  const valuations = Object.values(savedValuations);

  if (valuations.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6 text-center text-muted-foreground">
          No saved valuations to compare. Save some companies first!
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Compare Saved Companies</CardTitle>
        <CardDescription>Click a ticker to reload its custom valuation parameters.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ticker</TableHead>
                <TableHead>Current Price</TableHead>
                <TableHead>DCF Base Value</TableHead>
                <TableHead>Upside/Downside</TableHead>
                <TableHead>Assumed WACC</TableHead>
                <TableHead>Assumed Growth</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {valuations.map((val) => {
                const currentPrice = val.financialData.currentPrice;
                const intrinsicValue = val.results.dcf.intrinsicValuePerShare;
                const upsideDownside = ((intrinsicValue - currentPrice) / currentPrice) * 100;
                const isUndervalued = intrinsicValue > currentPrice;

                return (
                  <TableRow key={val.ticker} className="cursor-pointer hover:bg-muted/50" onClick={() => onLoadCompany(val.ticker)}>
                    <TableCell className="font-bold text-blue-600">{val.ticker}</TableCell>
                    <TableCell>${currentPrice.toFixed(2)}</TableCell>
                    <TableCell>${intrinsicValue.toFixed(2)}</TableCell>
                    <TableCell className={isUndervalued ? 'text-green-600' : 'text-red-600'}>
                      {upsideDownside > 0 ? '+' : ''}{upsideDownside.toFixed(2)}%
                    </TableCell>
                    <TableCell>{(val.results.dcf.assumptionsUsed!.discountRateWACC * 100).toFixed(1)}%</TableCell>
                    <TableCell>{(val.results.dcf.assumptionsUsed!.revenueGrowthRate * 100).toFixed(1)}%</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

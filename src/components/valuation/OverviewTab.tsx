import { CompanyProfile } from '@/lib/mock-data';
import { CompanyValuation } from '@/lib/valuation-engine/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, DollarSign, Activity, CreditCard } from 'lucide-react';

interface OverviewTabProps {
  profile: CompanyProfile;
  valuation: CompanyValuation;
}

export function OverviewTab({ profile, valuation }: OverviewTabProps) {
  const formatCurrency = (value: number) => {
    if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
    return `$${value.toFixed(2)}`;
  };

  const currentPrice = profile.financialData.currentPrice;
  const intrinsicValue = valuation.results.dcf.intrinsicValuePerShare;
  const isUndervalued = intrinsicValue > currentPrice;
  const marginOfSafety = Math.abs((intrinsicValue - currentPrice) / currentPrice) * 100;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card className="col-span-4">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-2xl">{profile.name}</CardTitle>
              <CardDescription className="text-lg font-medium">{profile.ticker} | {profile.sector} | {profile.industry}</CardDescription>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold">${currentPrice.toFixed(2)}</div>
              <div className="text-sm text-muted-foreground">Current Price</div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{profile.description}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            DCF Intrinsic Value
          </CardTitle>
          <DollarSign className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">${intrinsicValue.toFixed(2)}</div>
          <p className="text-xs text-muted-foreground mt-1 flex items-center">
            {isUndervalued ? (
              <span className="text-green-600 flex items-center font-medium">
                <TrendingUp className="h-3 w-3 mr-1" />
                {marginOfSafety.toFixed(2)}% Undervalued
              </span>
            ) : (
              <span className="text-red-600 flex items-center font-medium">
                <TrendingDown className="h-3 w-3 mr-1" />
                {marginOfSafety.toFixed(2)}% Overvalued
              </span>
            )}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Market Cap
          </CardTitle>
          <Activity className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {formatCurrency(profile.financialData.sharesOutstanding * currentPrice)}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Shares Out: {(profile.financialData.sharesOutstanding / 1e9).toFixed(2)}B
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Revenue (TTM)</CardTitle>
          <CreditCard className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatCurrency(profile.financialData.revenue)}</div>
          <p className="text-xs text-muted-foreground mt-1">
            Margin: {(profile.defaultAssumptions.operatingMargin * 100).toFixed(1)}%
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">P/E Ratio</CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{profile.financialData.peRatio?.toFixed(2) || 'N/A'}</div>
          <p className="text-xs text-muted-foreground mt-1">
            EPS: ${profile.financialData.eps?.toFixed(2) || 'N/A'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

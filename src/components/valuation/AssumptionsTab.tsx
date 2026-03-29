import { CompanyProfile } from '@/lib/mock-data';
import { ValuationAssumptions } from '@/lib/valuation-engine/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { RotateCcw } from 'lucide-react';

interface AssumptionsTabProps {
  profile: CompanyProfile;
  assumptions: ValuationAssumptions;
  onAssumptionsChange: (assumptions: ValuationAssumptions) => void;
}

export function AssumptionsTab({ profile, assumptions, onAssumptionsChange }: AssumptionsTabProps) {

  const handleSliderChange = (key: keyof ValuationAssumptions, value: number | readonly number[]) => {
    // Value is an array containing a single number representing the percentage
    // Convert back from percentage to decimal before updating
    const numValue = Array.isArray(value) ? value[0] : value as number;
    const newValue = numValue / 100;

    onAssumptionsChange({
      ...assumptions,
      [key]: newValue
    });
  };

  const renderSlider = (
    label: string,
    description: string,
    key: keyof ValuationAssumptions,
    min: number = 0,
    max: number = 100,
    step: number = 0.5
  ) => {
    const currentValue = (assumptions[key] as number) * 100; // Convert to percentage for display
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label htmlFor={key} className="text-base">{label}</Label>
          <span className="font-bold text-lg">{currentValue.toFixed(1)}%</span>
        </div>
        <p className="text-sm text-muted-foreground">{description}</p>
        <Slider
          id={key}
          min={min}
          max={max}
          step={step}
          value={[currentValue]}
          onValueChange={(val) => handleSliderChange(key, val)}
          className="py-4"
        />
      </div>
    );
  };

  const resetAssumptions = () => {
    onAssumptionsChange(profile.defaultAssumptions);
  };

  return (
    <div className="grid gap-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Assumption Controls</h2>
          <p className="text-muted-foreground">Adjust the sliders to see real-time changes in intrinsic value.</p>
        </div>
        <Button variant="outline" onClick={resetAssumptions}>
          <RotateCcw className="mr-2 h-4 w-4" /> Reset to Defaults
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Growth & Returns</CardTitle>
            <CardDescription>Primary drivers for Discounted Cash Flow.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {renderSlider('Revenue Growth Rate', 'Expected annualized revenue growth over the next 5 years.', 'revenueGrowthRate', -20, 50, 0.5)}
            {renderSlider('Operating Margin (EBIT)', 'Expected operating profit margin.', 'operatingMargin', -10, 80, 0.5)}
            {renderSlider('Discount Rate (WACC)', 'Weighted Average Cost of Capital used to discount future cash flows.', 'discountRateWACC', 1, 25, 0.5)}
            {renderSlider('Terminal Growth Rate', 'Perpetual growth rate after the 5-year projection period.', 'terminalGrowthRate', 0, 6, 0.1)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Capital Requirements</CardTitle>
            <CardDescription>Metrics driving Free Cash Flow calculations.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {renderSlider('Tax Rate', 'Effective tax rate applied to EBIT.', 'taxRate', 0, 40, 0.5)}
            {renderSlider('CapEx (% of Revenue)', 'Capital expenditures required to maintain growth.', 'capexAsPercentOfRevenue', 0, 50, 0.5)}
            {renderSlider('D&A (% of Revenue)', 'Depreciation and Amortization as a percent of revenue.', 'dnAAsPercentOfRevenue', 0, 30, 0.5)}
            {renderSlider('Net Working Capital (% of Rev)', 'Change in Net Working Capital requirements.', 'nwcAsPercentOfRevenue', -20, 20, 0.5)}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

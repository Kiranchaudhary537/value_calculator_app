'use client';

import { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

// Subcomponents to be implemented later
import { OverviewTab } from '@/components/valuation/OverviewTab';
import { FinancialsTab } from '@/components/valuation/FinancialsTab';
import { ValuationTab } from '@/components/valuation/ValuationTab';
import { AssumptionsTab } from '@/components/valuation/AssumptionsTab';
import { CompareSaved } from '@/components/valuation/CompareSaved';

import { ValuationEngine } from '@/lib/valuation-engine';
import { CompanyProfile } from '@/lib/mock-data';
import { CompanyValuation, ValuationAssumptions } from '@/lib/valuation-engine/types';

export default function Dashboard() {
  const [tickerInput, setTickerInput] = useState('AAPL');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [companyProfile, setCompanyProfile] = useState<CompanyProfile | null>(null);
  const [assumptions, setAssumptions] = useState<ValuationAssumptions | null>(null);
  const [valuation, setValuation] = useState<CompanyValuation | null>(null);

  // Advanced Features State
  const [savedValuations, setSavedValuations] = useState<Record<string, CompanyValuation>>({});

  // Load saved valuations on mount
  useEffect(() => {
    const saved = localStorage.getItem('savedValuations');
    if (saved) {
      try {
        setSavedValuations(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse saved valuations", e);
      }
    }
  }, []);

  const saveCurrentValuation = () => {
    if (companyProfile && valuation) {
      const newSaved = {
        ...savedValuations,
        [companyProfile.ticker]: valuation
      };
      setSavedValuations(newSaved);
      localStorage.setItem('savedValuations', JSON.stringify(newSaved));
      alert(`Valuation for ${companyProfile.ticker} saved successfully!`);
    }
  };

  const exportToCSV = () => {
    if (!companyProfile || !valuation) return;

    const data = [
      ['Metric', 'Value'],
      ['Company', companyProfile.name],
      ['Ticker', companyProfile.ticker],
      ['Current Price', `$${companyProfile.financialData.currentPrice.toFixed(2)}`],
      ['DCF Base Value', `$${valuation.results.dcf.intrinsicValuePerShare.toFixed(2)}`],
      ['DCF Best Case', `$${valuation.scenarios.best.dcf.intrinsicValuePerShare.toFixed(2)}`],
      ['DCF Worst Case', `$${valuation.scenarios.worst.dcf.intrinsicValuePerShare.toFixed(2)}`],
      ['Comparables Value', valuation.results.comparables ? `$${valuation.results.comparables.intrinsicValuePerShare.toFixed(2)}` : 'N/A'],
      ['DDM Value', valuation.results.ddm ? `$${valuation.results.ddm.intrinsicValuePerShare.toFixed(2)}` : 'N/A'],
      ['Revenue Growth (Assumed)', `${(valuation.results.dcf.assumptionsUsed!.revenueGrowthRate * 100).toFixed(2)}%`],
      ['WACC (Assumed)', `${(valuation.results.dcf.assumptionsUsed!.discountRateWACC * 100).toFixed(2)}%`]
    ];

    const csvContent = data.map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${companyProfile.ticker}_valuation_report.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const fetchCompanyData = async (ticker: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/companies/${ticker}`);
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to fetch company data');
      }
      const data: CompanyProfile = await res.json();
      setCompanyProfile(data);
      setAssumptions(data.defaultAssumptions);

      // Calculate initial valuation
      const val = ValuationEngine.evaluateCompany(
        data.name,
        data.ticker,
        data.financialData,
        data.defaultAssumptions
      );
      setValuation(val);

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchCompanyData('AAPL');
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (tickerInput.trim()) {
      fetchCompanyData(tickerInput.trim().toUpperCase());
    }
  };

  // Callback for when assumptions change in the UI
  const handleAssumptionsChange = (newAssumptions: ValuationAssumptions) => {
    setAssumptions(newAssumptions);
    if (companyProfile) {
      const updatedValuation = ValuationEngine.evaluateCompany(
        companyProfile.name,
        companyProfile.ticker,
        companyProfile.financialData,
        newAssumptions
      );
      setValuation(updatedValuation);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Valuation Dashboard</h1>
          <p className="text-muted-foreground">
            Search for a company to calculate its intrinsic value. Try AAPL, MSFT, or TSLA.
          </p>
          <div className="mt-4 flex gap-2">
             <Button variant="outline" size="sm" onClick={saveCurrentValuation} disabled={!valuation}>
               Save Current Valuation
             </Button>
             <Button variant="outline" size="sm" onClick={exportToCSV} disabled={!valuation}>
               Export to CSV
             </Button>
          </div>
        </div>
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row items-end md:items-center space-y-2 md:space-y-0 md:space-x-2">
          <Input
            type="text"
            placeholder="Search ticker..."
            value={tickerInput}
            onChange={(e) => setTickerInput(e.target.value)}
            className="w-full md:w-[200px]"
          />
          <Button type="submit" disabled={loading}>
            {loading ? 'Searching...' : <Search className="h-4 w-4" />}
          </Button>
        </form>
      </div>

      {error && (
        <Card className="border-red-500 bg-red-50 text-red-900">
          <CardContent className="pt-6">
            <p>{error}</p>
          </CardContent>
        </Card>
      )}

      {!loading && companyProfile && valuation && assumptions && (
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="grid w-full grid-cols-5 lg:w-[600px]">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="financials">Financials</TabsTrigger>
            <TabsTrigger value="valuation">Valuation</TabsTrigger>
            <TabsTrigger value="assumptions">Assumptions</TabsTrigger>
            <TabsTrigger value="compare">Compare Saved</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <OverviewTab profile={companyProfile} valuation={valuation} />
          </TabsContent>

          <TabsContent value="financials">
            <FinancialsTab profile={companyProfile} />
          </TabsContent>

          <TabsContent value="valuation">
            <ValuationTab profile={companyProfile} valuation={valuation} assumptions={assumptions} />
          </TabsContent>

          <TabsContent value="assumptions">
            <AssumptionsTab
              profile={companyProfile}
              assumptions={assumptions}
              onAssumptionsChange={handleAssumptionsChange}
            />
          </TabsContent>
          <TabsContent value="compare">
            <CompareSaved
              savedValuations={savedValuations}
              onLoadCompany={(ticker) => {
                setTickerInput(ticker);
                fetchCompanyData(ticker);
              }}
            />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

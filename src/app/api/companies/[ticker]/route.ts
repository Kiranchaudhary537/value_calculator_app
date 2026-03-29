import { NextRequest, NextResponse } from 'next/server';
import { mockCompanies } from '@/lib/mock-data';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ ticker: string }> }
) {
  const resolvedParams = await params;
  const ticker = resolvedParams.ticker.toUpperCase();

  // Simulate network delay to test loading states
  await new Promise((resolve) => setTimeout(resolve, 800));

  const companyData = mockCompanies[ticker];

  if (!companyData) {
    return NextResponse.json(
      { error: 'Company not found. Try AAPL, MSFT, or TSLA.' },
      { status: 404 }
    );
  }

  return NextResponse.json(companyData);
}

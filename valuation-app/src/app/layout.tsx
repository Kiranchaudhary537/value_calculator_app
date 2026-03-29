import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'Intrinsic Value Calculator',
  description: 'Scenario-based analysis and user-controlled assumptions for intrinsic valuation.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="min-h-screen bg-neutral-50 text-neutral-900">
          <header className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur">
            <div className="container flex h-14 items-center px-4 max-w-7xl mx-auto">
              <div className="mr-4 flex">
                <a className="mr-6 flex items-center space-x-2" href="/">
                  <span className="font-bold sm:inline-block">Intrinsic Value Calculator</span>
                </a>
              </div>
            </div>
          </header>
          <main className="flex-1 container max-w-7xl mx-auto p-4 md:p-8">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}

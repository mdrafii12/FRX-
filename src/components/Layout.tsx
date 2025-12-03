import { ReactNode } from 'react';
import { Navigation } from './Navigation';
import { GlobalDashboard } from './GlobalDashboard';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-6 max-w-7xl">
        <Navigation />
        <GlobalDashboard />
        <main className="animate-slide-up">
          {children}
        </main>
      </div>
    </div>
  );
}

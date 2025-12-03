import { useTrading } from '@/context/TradingContext';
import { Progress } from '@/components/ui/progress';
import { TrendingUp, Target, Award, BarChart3, Globe, User } from 'lucide-react';

export function GlobalDashboard() {
  const { settings, getStats } = useTrading();
  const stats = getStats();

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  return (
    <div className="glass-card p-4 md:p-6 mb-6 animate-fade-in">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
            <User className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-foreground">{settings.name}</h2>
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Globe className="w-4 h-4" />
              <span>{settings.country}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-primary" />
          <span className="text-sm text-muted-foreground">Goal:</span>
          <span className="font-mono font-semibold text-primary">{formatCurrency(settings.goal)}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 md:gap-4">
        <StatCard
          label="Initial Balance"
          value={formatCurrency(settings.initialBalance)}
          icon={<BarChart3 className="w-4 h-4" />}
        />
        <StatCard
          label="Current Balance"
          value={formatCurrency(settings.currentBalance)}
          icon={<TrendingUp className="w-4 h-4" />}
          highlight
        />
        <StatCard
          label="Total Pips"
          value={stats.totalPips.toFixed(1)}
          icon={<BarChart3 className="w-4 h-4" />}
          positive={stats.totalPips >= 0}
        />
        <StatCard
          label="Win Rate"
          value={`${stats.winRate.toFixed(1)}%`}
          icon={<Award className="w-4 h-4" />}
          positive={stats.winRate >= 50}
        />
        <StatCard
          label="Trades Done"
          value={stats.tradesCompleted.toString()}
          icon={<BarChart3 className="w-4 h-4" />}
        />
        <StatCard
          label="Trades to Goal"
          value={stats.tradesRemaining.toString()}
          icon={<Target className="w-4 h-4" />}
        />
        <div className="col-span-2 md:col-span-4 lg:col-span-1 stat-card flex flex-col justify-center">
          <div className="text-xs text-muted-foreground mb-2">Progress to Goal</div>
          <Progress value={stats.progressPercent} className="h-2 mb-1" />
          <div className="text-xs font-mono text-primary">{stats.progressPercent.toFixed(1)}%</div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ 
  label, 
  value, 
  icon, 
  highlight = false,
  positive 
}: { 
  label: string; 
  value: string; 
  icon: React.ReactNode;
  highlight?: boolean;
  positive?: boolean;
}) {
  return (
    <div className={`stat-card ${highlight ? 'border-primary/50 animate-pulse-glow' : ''}`}>
      <div className="flex items-center gap-2 text-muted-foreground mb-1">
        {icon}
        <span className="text-xs">{label}</span>
      </div>
      <div className={`font-mono font-semibold text-sm md:text-base ${
        positive !== undefined 
          ? positive 
            ? 'text-success' 
            : 'text-destructive'
          : highlight 
            ? 'text-primary glow-text' 
            : 'text-foreground'
      }`}>
        {value}
      </div>
    </div>
  );
}

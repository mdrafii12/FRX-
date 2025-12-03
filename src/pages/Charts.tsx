import { Layout } from '@/components/Layout';
import { useTrading } from '@/context/TradingContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area, Legend
} from 'recharts';
import { TrendingUp, PieChart as PieChartIcon, BarChart3, Activity } from 'lucide-react';

export default function Charts() {
  const { trades, settings } = useTrading();

  // Balance growth over time
  const balanceHistory = trades.slice().reverse().map((trade, idx) => ({
    trade: idx + 1,
    balance: trade.balanceAfter,
    date: trade.date,
  }));

  if (balanceHistory.length === 0) {
    balanceHistory.push({ trade: 0, balance: settings.initialBalance, date: 'Start' });
  }

  // Win/Loss by pair
  const pairStats = trades.reduce((acc, trade) => {
    if (!acc[trade.pair]) {
      acc[trade.pair] = { pair: trade.pair, wins: 0, losses: 0, pips: 0 };
    }
    if (trade.result === 'win') {
      acc[trade.pair].wins++;
    } else {
      acc[trade.pair].losses++;
    }
    acc[trade.pair].pips += trade.pips;
    return acc;
  }, {} as Record<string, { pair: string; wins: number; losses: number; pips: number }>);

  const pairData = Object.values(pairStats);

  // Win/Loss distribution
  const wins = trades.filter(t => t.result === 'win').length;
  const losses = trades.filter(t => t.result === 'loss').length;
  const winLossData = [
    { name: 'Wins', value: wins, color: 'hsl(var(--success))' },
    { name: 'Losses', value: losses, color: 'hsl(var(--destructive))' },
  ];

  // Pips over time
  let cumulativePips = 0;
  const pipsHistory = trades.slice().reverse().map((trade, idx) => {
    cumulativePips += trade.pips;
    return {
      trade: idx + 1,
      pips: trade.pips,
      cumulative: cumulativePips,
      date: trade.date,
    };
  });

  // Monthly performance
  const monthlyData = trades.reduce((acc, trade) => {
    const month = trade.date.substring(0, 7);
    if (!acc[month]) {
      acc[month] = { month, profit: 0, trades: 0 };
    }
    acc[month].profit += trade.profit;
    acc[month].trades++;
    return acc;
  }, {} as Record<string, { month: string; profit: number; trades: number }>);

  const monthlyArray = Object.values(monthlyData).sort((a, b) => a.month.localeCompare(b.month));

  const tooltipStyle = {
    contentStyle: {
      backgroundColor: 'hsl(var(--card))',
      border: '1px solid hsl(var(--border))',
      borderRadius: '8px',
    },
  };

  return (
    <Layout>
      <div className="space-y-6">
        {trades.length === 0 ? (
          <Card className="glass-card">
            <CardContent className="py-12 text-center">
              <BarChart3 className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No Data Yet</h3>
              <p className="text-muted-foreground">
                Start logging trades in the Trading Journal to see your analytics here.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Balance Growth */}
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    Balance Growth
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={balanceHistory}>
                        <defs>
                          <linearGradient id="balanceGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="trade" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                        <Tooltip {...tooltipStyle} />
                        <Area
                          type="monotone"
                          dataKey="balance"
                          stroke="hsl(var(--primary))"
                          strokeWidth={2}
                          fill="url(#balanceGradient)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Win/Loss Pie Chart */}
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <PieChartIcon className="w-5 h-5 text-primary" />
                    Win/Loss Distribution
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-72 flex items-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={winLossData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {winLossData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip {...tooltipStyle} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Pips Over Time */}
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Activity className="w-5 h-5 text-primary" />
                    Cumulative Pips
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={pipsHistory}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="trade" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                        <Tooltip {...tooltipStyle} />
                        <Line
                          type="monotone"
                          dataKey="cumulative"
                          stroke="hsl(var(--success))"
                          strokeWidth={2}
                          dot={{ fill: 'hsl(var(--success))' }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Performance by Pair */}
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-primary" />
                    Performance by Pair
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={pairData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                        <YAxis type="category" dataKey="pair" stroke="hsl(var(--muted-foreground))" fontSize={12} width={80} />
                        <Tooltip {...tooltipStyle} />
                        <Legend />
                        <Bar dataKey="wins" name="Wins" fill="hsl(var(--success))" />
                        <Bar dataKey="losses" name="Losses" fill="hsl(var(--destructive))" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Monthly Performance */}
            {monthlyArray.length > 0 && (
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-primary" />
                    Monthly Performance
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyArray}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                        <Tooltip {...tooltipStyle} />
                        <Bar
                          dataKey="profit"
                          name="Profit/Loss"
                          fill="hsl(var(--primary))"
                        >
                          {monthlyArray.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={entry.profit >= 0 ? 'hsl(var(--success))' : 'hsl(var(--destructive))'}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}

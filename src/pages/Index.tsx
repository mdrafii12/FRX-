import { Layout } from '@/components/Layout';
import { useTrading } from '@/context/TradingContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Settings, TrendingUp, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Index() {
  const { settings, trades, updateSettings } = useTrading();
  const [editingSettings, setEditingSettings] = useState(false);
  const [formData, setFormData] = useState(settings);

  const balanceHistory = trades.slice().reverse().map((trade, idx) => ({
    trade: idx + 1,
    balance: trade.balanceAfter,
  }));

  if (balanceHistory.length === 0) {
    balanceHistory.push({ trade: 0, balance: settings.initialBalance });
  }

  const wins = trades.filter(t => t.result === 'win').length;
  const losses = trades.filter(t => t.result === 'loss').length;
  const winLossData = [
    { name: 'Wins', value: wins, color: 'hsl(var(--success))' },
    { name: 'Losses', value: losses, color: 'hsl(var(--destructive))' },
  ];

  const handleSaveSettings = () => {
    updateSettings(formData);
    setEditingSettings(false);
  };

  const recentTrades = trades.slice(0, 5);

  return (
    <Layout>
      <div className="space-y-6">
        {/* Quick Actions */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link to="/compound-planner">
            <Card className="glass-card hover:border-primary/50 transition-all cursor-pointer group">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center group-hover:bg-primary/30 transition-colors">
                  <TrendingUp className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Compound Planner</p>
                  <p className="text-xs text-muted-foreground">Plan trades</p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground ml-auto group-hover:text-primary transition-colors" />
              </CardContent>
            </Card>
          </Link>
          <Link to="/journal">
            <Card className="glass-card hover:border-primary/50 transition-all cursor-pointer group">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-success/20 flex items-center justify-center group-hover:bg-success/30 transition-colors">
                  <TrendingUp className="w-5 h-5 text-success" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Trading Journal</p>
                  <p className="text-xs text-muted-foreground">Log trades</p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground ml-auto group-hover:text-success transition-colors" />
              </CardContent>
            </Card>
          </Link>
          <Link to="/calculator">
            <Card className="glass-card hover:border-primary/50 transition-all cursor-pointer group">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-warning/20 flex items-center justify-center group-hover:bg-warning/30 transition-colors">
                  <TrendingUp className="w-5 h-5 text-warning" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Pip Calculator</p>
                  <p className="text-xs text-muted-foreground">Calculate risk</p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground ml-auto group-hover:text-warning transition-colors" />
              </CardContent>
            </Card>
          </Link>
          <Link to="/charts">
            <Card className="glass-card hover:border-primary/50 transition-all cursor-pointer group">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-chart-5/20 flex items-center justify-center group-hover:bg-chart-5/30 transition-colors">
                  <TrendingUp className="w-5 h-5 text-chart-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Charts</p>
                  <p className="text-xs text-muted-foreground">View analytics</p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground ml-auto group-hover:text-chart-5 transition-colors" />
              </CardContent>
            </Card>
          </Link>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Balance Growth Chart */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                Balance Growth
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={balanceHistory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="trade" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="balance"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      dot={{ fill: 'hsl(var(--primary))' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Win/Loss Distribution */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="text-lg">Win/Loss Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center">
                {trades.length > 0 ? (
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
                      >
                        {winLossData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-muted-foreground">No trades recorded yet</p>
                )}
              </div>
              <div className="flex justify-center gap-6 mt-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-success" />
                  <span className="text-sm text-muted-foreground">Wins: {wins}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-destructive" />
                  <span className="text-sm text-muted-foreground">Losses: {losses}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* User Settings */}
          <Card className="glass-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <Settings className="w-5 h-5 text-primary" />
                Account Settings
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditingSettings(!editingSettings)}
              >
                {editingSettings ? 'Cancel' : 'Edit'}
              </Button>
            </CardHeader>
            <CardContent>
              {editingSettings ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Name</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="country">Country</Label>
                      <Input
                        id="country"
                        value={formData.country}
                        onChange={e => setFormData(prev => ({ ...prev, country: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="initialBalance">Initial Balance ($)</Label>
                      <Input
                        id="initialBalance"
                        type="number"
                        value={formData.initialBalance}
                        onChange={e => setFormData(prev => ({ ...prev, initialBalance: parseFloat(e.target.value) || 0 }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="goal">Account Goal ($)</Label>
                      <Input
                        id="goal"
                        type="number"
                        value={formData.goal}
                        onChange={e => setFormData(prev => ({ ...prev, goal: parseFloat(e.target.value) || 0 }))}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="riskPercent">Risk %</Label>
                      <Input
                        id="riskPercent"
                        type="number"
                        step="0.1"
                        value={formData.riskPercent}
                        onChange={e => setFormData(prev => ({ ...prev, riskPercent: parseFloat(e.target.value) || 0 }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="pipTarget">Pip Target</Label>
                      <Input
                        id="pipTarget"
                        type="number"
                        value={formData.pipTarget}
                        onChange={e => setFormData(prev => ({ ...prev, pipTarget: parseFloat(e.target.value) || 0 }))}
                      />
                    </div>
                  </div>
                  <Button onClick={handleSaveSettings} className="w-full">
                    Save Settings
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex justify-between py-2 border-b border-border">
                    <span className="text-muted-foreground">Name</span>
                    <span className="font-medium">{settings.name}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-border">
                    <span className="text-muted-foreground">Country</span>
                    <span className="font-medium">{settings.country}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-border">
                    <span className="text-muted-foreground">Initial Balance</span>
                    <span className="font-mono font-medium">${settings.initialBalance.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-border">
                    <span className="text-muted-foreground">Account Goal</span>
                    <span className="font-mono font-medium">${settings.goal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-border">
                    <span className="text-muted-foreground">Risk %</span>
                    <span className="font-mono font-medium">{settings.riskPercent}%</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-muted-foreground">Pip Target</span>
                    <span className="font-mono font-medium">{settings.pipTarget} pips</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Trades */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="text-lg">Recent Trades</CardTitle>
            </CardHeader>
            <CardContent>
              {recentTrades.length > 0 ? (
                <div className="space-y-3">
                  {recentTrades.map(trade => (
                    <div
                      key={trade.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-secondary/50"
                    >
                      <div>
                        <p className="font-medium">{trade.pair}</p>
                        <p className="text-xs text-muted-foreground">{trade.date}</p>
                      </div>
                      <div className="text-right">
                        <p className={`font-mono font-semibold ${trade.result === 'win' ? 'text-success' : 'text-destructive'}`}>
                          {trade.result === 'win' ? '+' : ''}{trade.pips} pips
                        </p>
                        <p className={`text-xs ${trade.result === 'win' ? 'text-success' : 'text-destructive'}`}>
                          {trade.result === 'win' ? '+' : ''}${trade.profit.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">
                  No trades recorded yet. Start logging your trades in the Trading Journal.
                </p>
              )}
              {trades.length > 5 && (
                <Link to="/journal">
                  <Button variant="outline" className="w-full mt-4">
                    View All Trades
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}

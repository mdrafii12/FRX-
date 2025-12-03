import { Layout } from '@/components/Layout';
import { useTrading, Trade } from '@/context/TradingContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useState } from 'react';
import { BookOpen, Plus, Download, Trash2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

const CURRENCY_PAIRS = [
  'EUR/USD', 'GBP/USD', 'USD/JPY', 'USD/CHF', 'AUD/USD', 'USD/CAD', 'NZD/USD',
  'EUR/GBP', 'EUR/JPY', 'GBP/JPY', 'XAU/USD', 'BTC/USD', 'ETH/USD'
];

export default function TradingJournal() {
  const { settings, trades, addTrade, deleteTrade, getStats } = useTrading();
  const stats = getStats();

  const [formData, setFormData] = useState({
    pair: 'EUR/USD',
    entry: '',
    stopLoss: '',
    takeProfit: '',
    riskPercent: settings.riskPercent.toString(),
    pips: '',
    result: 'win' as 'win' | 'loss',
    date: new Date().toISOString().split('T')[0],
    notes: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const pips = parseFloat(formData.pips);
    const riskPercent = parseFloat(formData.riskPercent);
    const riskAmount = settings.currentBalance * (riskPercent / 100);
    const profit = formData.result === 'win' ? riskAmount : -riskAmount;
    const balanceAfter = settings.currentBalance + profit;

    const trade: Omit<Trade, 'id'> = {
      date: formData.date,
      pair: formData.pair,
      entry: parseFloat(formData.entry) || 0,
      stopLoss: parseFloat(formData.stopLoss) || 0,
      takeProfit: parseFloat(formData.takeProfit) || 0,
      riskPercent,
      pips: formData.result === 'win' ? pips : -pips,
      result: formData.result,
      notes: formData.notes,
      profit,
      balanceAfter,
    };

    addTrade(trade);
    toast({
      title: 'Trade logged',
      description: `${formData.pair} ${formData.result} recorded`,
    });

    // Reset form
    setFormData(prev => ({
      ...prev,
      entry: '',
      stopLoss: '',
      takeProfit: '',
      pips: '',
      notes: '',
    }));
  };

  const handleDelete = (id: string) => {
    deleteTrade(id);
    toast({
      title: 'Trade deleted',
      description: 'Trade has been removed from your journal',
    });
  };

  const exportToCSV = () => {
    const headers = ['Date', 'Pair', 'Entry', 'Stop Loss', 'Take Profit', 'Risk %', 'Pips', 'Result', 'Profit', 'Balance', 'Notes'];
    const rows = trades.map(t => [
      t.date, t.pair, t.entry, t.stopLoss, t.takeProfit, t.riskPercent, t.pips, t.result, t.profit.toFixed(2), t.balanceAfter.toFixed(2), t.notes
    ]);
    
    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `trading-journal-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    
    toast({
      title: 'Export complete',
      description: 'Your trading journal has been exported to CSV',
    });
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Trade Entry Form */}
          <Card className="glass-card lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Plus className="w-5 h-5 text-primary" />
                Log New Trade
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="pair">Currency Pair</Label>
                  <Select
                    value={formData.pair}
                    onValueChange={value => setFormData(prev => ({ ...prev, pair: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCY_PAIRS.map(pair => (
                        <SelectItem key={pair} value={pair}>{pair}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="entry">Entry Price</Label>
                    <Input
                      id="entry"
                      type="number"
                      step="0.00001"
                      value={formData.entry}
                      onChange={e => setFormData(prev => ({ ...prev, entry: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="stopLoss">Stop Loss</Label>
                    <Input
                      id="stopLoss"
                      type="number"
                      step="0.00001"
                      value={formData.stopLoss}
                      onChange={e => setFormData(prev => ({ ...prev, stopLoss: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="takeProfit">Take Profit</Label>
                    <Input
                      id="takeProfit"
                      type="number"
                      step="0.00001"
                      value={formData.takeProfit}
                      onChange={e => setFormData(prev => ({ ...prev, takeProfit: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="riskPercent">Risk %</Label>
                    <Input
                      id="riskPercent"
                      type="number"
                      step="0.1"
                      value={formData.riskPercent}
                      onChange={e => setFormData(prev => ({ ...prev, riskPercent: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="pips">Pips Gained/Lost</Label>
                    <Input
                      id="pips"
                      type="number"
                      step="0.1"
                      value={formData.pips}
                      onChange={e => setFormData(prev => ({ ...prev, pips: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="result">Result</Label>
                    <Select
                      value={formData.result}
                      onValueChange={(value: 'win' | 'loss') => setFormData(prev => ({ ...prev, result: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="win">Win</SelectItem>
                        <SelectItem value="loss">Loss</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={e => setFormData(prev => ({ ...prev, date: e.target.value }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={e => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Trade analysis, lessons learned..."
                    rows={3}
                  />
                </div>

                <Button type="submit" className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Log Trade
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Trade History */}
          <Card className="glass-card lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary" />
                Trade History
              </CardTitle>
              <Button variant="outline" size="sm" onClick={exportToCSV} disabled={trades.length === 0}>
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </Button>
            </CardHeader>
            <CardContent>
              {trades.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Pair</TableHead>
                        <TableHead>Pips</TableHead>
                        <TableHead>P/L</TableHead>
                        <TableHead>Balance</TableHead>
                        <TableHead>Result</TableHead>
                        <TableHead className="w-10"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {trades.map(trade => (
                        <TableRow key={trade.id}>
                          <TableCell className="font-mono text-sm">{trade.date}</TableCell>
                          <TableCell className="font-medium">{trade.pair}</TableCell>
                          <TableCell className={`font-mono ${
                            trade.pips > 0 ? 'text-success' : 'text-destructive'
                          }`}>
                            {trade.pips > 0 ? '+' : ''}{trade.pips}
                          </TableCell>
                          <TableCell className={`font-mono ${
                            trade.profit > 0 ? 'text-success' : 'text-destructive'
                          }`}>
                            {formatCurrency(trade.profit)}
                          </TableCell>
                          <TableCell className="font-mono">
                            {formatCurrency(trade.balanceAfter)}
                          </TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              trade.result === 'win' 
                                ? 'bg-success/20 text-success' 
                                : 'bg-destructive/20 text-destructive'
                            }`}>
                              {trade.result.toUpperCase()}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(trade.id)}
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-12">
                  <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    No trades recorded yet. Start logging your trades using the form.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="glass-card">
            <CardContent className="p-4 text-center">
              <p className="text-sm text-muted-foreground mb-1">Total Trades</p>
              <p className="text-2xl font-bold font-mono">{stats.tradesCompleted}</p>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="p-4 text-center">
              <p className="text-sm text-muted-foreground mb-1">Win Rate</p>
              <p className={`text-2xl font-bold font-mono ${stats.winRate >= 50 ? 'text-success' : 'text-destructive'}`}>
                {stats.winRate.toFixed(1)}%
              </p>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="p-4 text-center">
              <p className="text-sm text-muted-foreground mb-1">Total Pips</p>
              <p className={`text-2xl font-bold font-mono ${stats.totalPips >= 0 ? 'text-success' : 'text-destructive'}`}>
                {stats.totalPips >= 0 ? '+' : ''}{stats.totalPips.toFixed(1)}
              </p>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="p-4 text-center">
              <p className="text-sm text-muted-foreground mb-1">Total P/L</p>
              <p className={`text-2xl font-bold font-mono ${
                settings.currentBalance >= settings.initialBalance ? 'text-success' : 'text-destructive'
              }`}>
                {formatCurrency(settings.currentBalance - settings.initialBalance)}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}

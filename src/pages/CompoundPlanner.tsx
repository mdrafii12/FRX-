import { Layout } from '@/components/Layout';
import { useTrading } from '@/context/TradingContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useState, useEffect } from 'react';
import { Calculator, RefreshCw, CheckCircle, XCircle, Plus } from 'lucide-react';

export default function CompoundPlanner() {
  const { settings, compoundTable, updateCompoundTable, updateSettings, resetCompoundTable } = useTrading();
  
  const [plannerSettings, setPlannerSettings] = useState({
    initialBalance: settings.initialBalance,
    riskPercent: settings.riskPercent,
    pipTarget: settings.pipTarget,
    goal: settings.goal,
  });

  const [generatedTable, setGeneratedTable] = useState(compoundTable);

  useEffect(() => {
    if (compoundTable.length > 0) {
      setGeneratedTable(compoundTable);
    }
  }, [compoundTable]);

  const calculateLotSize = (balance: number) => {
    const riskAmount = balance * (plannerSettings.riskPercent / 100);
    // Assuming $10 per pip per lot for standard calculation
    const lotSize = riskAmount / (plannerSettings.pipTarget * 10);
    return Math.round(lotSize * 100) / 100;
  };

  const generateCompoundTable = () => {
    const table = [];
    let currentBalance = plannerSettings.initialBalance;
    let tradeNumber = 1;

    while (currentBalance < plannerSettings.goal && tradeNumber <= 100) {
      const lotSize = calculateLotSize(currentBalance);
      const riskAmount = currentBalance * (plannerSettings.riskPercent / 100);
      const expectedProfit = riskAmount; // 1:1 RR assumption

      table.push({
        tradeNumber,
        lotSize,
        pips: 0,
        profit: 0,
        newBalance: currentBalance,
        result: 'pending' as const,
      });

      currentBalance += expectedProfit;
      tradeNumber++;
    }

    setGeneratedTable(table);
    updateCompoundTable(table);
  };

  const recordResult = (tradeNumber: number, result: 'win' | 'loss') => {
    const updatedTable = generatedTable.map((entry, idx) => {
      if (entry.tradeNumber === tradeNumber) {
        const prevBalance = idx === 0 
          ? plannerSettings.initialBalance 
          : generatedTable[idx - 1].newBalance;
        
        const riskAmount = prevBalance * (plannerSettings.riskPercent / 100);
        const profit = result === 'win' ? riskAmount : -riskAmount;
        const newBalance = prevBalance + profit;

        return {
          ...entry,
          pips: result === 'win' ? plannerSettings.pipTarget : -plannerSettings.pipTarget,
          profit,
          newBalance,
          result,
        };
      }
      
      // Update subsequent entries
      if (entry.tradeNumber > tradeNumber && generatedTable[idx - 1]) {
        const prevEntry = generatedTable.find(e => e.tradeNumber === entry.tradeNumber - 1);
        if (prevEntry && prevEntry.result !== 'pending') {
          const lotSize = calculateLotSize(prevEntry.newBalance);
          return {
            ...entry,
            lotSize,
            newBalance: prevEntry.newBalance,
          };
        }
      }
      
      return entry;
    });

    setGeneratedTable(updatedTable);
    updateCompoundTable(updatedTable);

    // Update current balance
    const lastCompleted = updatedTable.filter(e => e.result !== 'pending').pop();
    if (lastCompleted) {
      updateSettings({ currentBalance: lastCompleted.newBalance });
    }
  };

  const handleReset = () => {
    resetCompoundTable();
    setGeneratedTable([]);
    updateSettings({ currentBalance: plannerSettings.initialBalance });
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  // Calculate projections
  const estimatedTrades = Math.ceil(
    Math.log(plannerSettings.goal / plannerSettings.initialBalance) / 
    Math.log(1 + plannerSettings.riskPercent / 100)
  );

  return (
    <Layout>
      <div className="space-y-6">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Planner Settings */}
          <Card className="glass-card lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Calculator className="w-5 h-5 text-primary" />
                Planner Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="initial">Initial Balance ($)</Label>
                <Input
                  id="initial"
                  type="number"
                  value={plannerSettings.initialBalance}
                  onChange={e => setPlannerSettings(prev => ({
                    ...prev,
                    initialBalance: parseFloat(e.target.value) || 0
                  }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="risk">Risk % per Trade</Label>
                <Input
                  id="risk"
                  type="number"
                  step="0.1"
                  value={plannerSettings.riskPercent}
                  onChange={e => setPlannerSettings(prev => ({
                    ...prev,
                    riskPercent: parseFloat(e.target.value) || 0
                  }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pip">Pip Target</Label>
                <Input
                  id="pip"
                  type="number"
                  value={plannerSettings.pipTarget}
                  onChange={e => setPlannerSettings(prev => ({
                    ...prev,
                    pipTarget: parseFloat(e.target.value) || 0
                  }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="goal">Account Goal ($)</Label>
                <Input
                  id="goal"
                  type="number"
                  value={plannerSettings.goal}
                  onChange={e => setPlannerSettings(prev => ({
                    ...prev,
                    goal: parseFloat(e.target.value) || 0
                  }))}
                />
              </div>
              
              <div className="pt-4 space-y-3">
                <Button onClick={generateCompoundTable} className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Generate Plan
                </Button>
                <Button onClick={handleReset} variant="outline" className="w-full">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Reset Plan
                </Button>
              </div>

              {/* Projections */}
              <div className="pt-4 border-t border-border">
                <h4 className="text-sm font-medium mb-3 text-muted-foreground">Projections</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Est. Trades to Goal</span>
                    <span className="font-mono font-medium">{estimatedTrades}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Risk per Trade</span>
                    <span className="font-mono font-medium">
                      {formatCurrency(plannerSettings.initialBalance * (plannerSettings.riskPercent / 100))}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">First Lot Size</span>
                    <span className="font-mono font-medium">
                      {calculateLotSize(plannerSettings.initialBalance)}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Compound Table */}
          <Card className="glass-card lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-lg">Compounding Plan</CardTitle>
            </CardHeader>
            <CardContent>
              {generatedTable.length > 0 ? (
                <div className="max-h-[600px] overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-16">#</TableHead>
                        <TableHead>Lot Size</TableHead>
                        <TableHead>Pips</TableHead>
                        <TableHead>Profit/Loss</TableHead>
                        <TableHead>Balance</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {generatedTable.map((entry, idx) => {
                        const prevBalance = idx === 0 
                          ? plannerSettings.initialBalance 
                          : generatedTable[idx - 1]?.newBalance || plannerSettings.initialBalance;
                        const isNextPending = entry.result === 'pending' && 
                          (idx === 0 || generatedTable[idx - 1]?.result !== 'pending');

                        return (
                          <TableRow 
                            key={entry.tradeNumber}
                            className={isNextPending ? 'bg-primary/5 border-l-2 border-l-primary' : ''}
                          >
                            <TableCell className="font-mono">{entry.tradeNumber}</TableCell>
                            <TableCell className="font-mono">{entry.lotSize}</TableCell>
                            <TableCell className={`font-mono ${
                              entry.pips > 0 ? 'text-success' : entry.pips < 0 ? 'text-destructive' : ''
                            }`}>
                              {entry.result !== 'pending' ? (entry.pips > 0 ? '+' : '') + entry.pips : '-'}
                            </TableCell>
                            <TableCell className={`font-mono ${
                              entry.profit > 0 ? 'text-success' : entry.profit < 0 ? 'text-destructive' : ''
                            }`}>
                              {entry.result !== 'pending' ? formatCurrency(entry.profit) : '-'}
                            </TableCell>
                            <TableCell className="font-mono">
                              {entry.result !== 'pending' ? formatCurrency(entry.newBalance) : formatCurrency(prevBalance)}
                            </TableCell>
                            <TableCell className="text-right">
                              {entry.result === 'pending' && isNextPending ? (
                                <div className="flex justify-end gap-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="text-success border-success/50 hover:bg-success/10"
                                    onClick={() => recordResult(entry.tradeNumber, 'win')}
                                  >
                                    <CheckCircle className="w-4 h-4 mr-1" />
                                    Win
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="text-destructive border-destructive/50 hover:bg-destructive/10"
                                    onClick={() => recordResult(entry.tradeNumber, 'loss')}
                                  >
                                    <XCircle className="w-4 h-4 mr-1" />
                                    Loss
                                  </Button>
                                </div>
                              ) : entry.result !== 'pending' ? (
                                <span className={`text-xs font-medium ${
                                  entry.result === 'win' ? 'text-success' : 'text-destructive'
                                }`}>
                                  {entry.result.toUpperCase()}
                                </span>
                              ) : (
                                <span className="text-xs text-muted-foreground">Pending</span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-12">
                  <Calculator className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground mb-4">
                    Configure your settings and generate a compounding plan
                  </p>
                  <Button onClick={generateCompoundTable}>
                    Generate Plan
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}

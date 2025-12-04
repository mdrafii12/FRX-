// src/components/CompoundPlanner.tsx
import { Layout } from '@/components/Layout';
import { useTrading } from '@/context/TradingContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useState, useEffect } from 'react';
import { Calculator, RefreshCw, CheckCircle, XCircle, Plus } from 'lucide-react';

/*
  Updated CompoundPlanner
  - Auto-extends projected rows until Account Goal is reached (Option B)
  - Per-row editable Risk:Reward (rrString) used for calculations
  - Shows Running Balance, Risk %, Pip Lot Size, R:R, Potential Risk, Potential Reward, Ending Balance
  - Uses actual Win/Loss results in earlier rows to determine subsequent running balances
  - Projected rows assume optimistic wins (used to extend until goal) but remain 'pending'
*/

type RowResult = 'pending' | 'win' | 'loss';

type CompoundRow = {
  tradeNumber: number;
  runningBalance: number;   // starting balance for the trade
  riskPercent: number;      // percent risk for the trade
  stopLossPips: number;     // SL pips for this trade
  pipLotSize: number;       // computed lot size
  rrString: string;         // e.g., "1:2"
  rrValue: number;          // numeric multiplier, e.g., 2
  potentialRisk: number;    // $ risked
  potentialReward: number;  // $ reward if TP hit
  pips: number;             // pips recorded for this trade (win=positive, loss=negative)
  profit: number;           // $ profit (positive) or loss (negative) for this trade
  endingBalance: number;    // balance after trade
  result: RowResult;
};

export default function CompoundPlanner() {
  const { settings, compoundTable, updateCompoundTable, updateSettings, resetCompoundTable } = useTrading();

  const [plannerSettings, setPlannerSettings] = useState({
    initialBalance: settings.initialBalance ?? 100,
    riskPercent: settings.riskPercent ?? 1,
    pipTarget: settings.pipTarget ?? 10,
    goal: settings.goal ?? 10000,
    defaultSL: (settings as any).stopLossPips ?? 20,
    defaultRR: (settings as any).rrString ?? '1:2',
  });

  const [generatedTable, setGeneratedTable] = useState<CompoundRow[]>([]);

  useEffect(() => {
    if (compoundTable && compoundTable.length > 0) {
      const mapped = compoundTable.map((r: any, idx: number) => mapLegacyRowToEnhanced(r, idx + 1, plannerSettings));
      // Recompute and ensure extension to goal
      const recomputed = recalcFromRowZero(mapped);
      const extended = ensureExtendToGoal(recomputed);
      setGeneratedTable(extended);
    } else {
      // initialize with one projected row
      setGeneratedTable([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compoundTable]);

  // parse R:R string into numeric multiplier (e.g., "1:3" -> 3)
  const parseRr = (s: string | number | undefined): number => {
    if (!s && s !== 0) return 1;
    const raw = String(s).trim();
    if (raw.includes(':')) {
      const [a, b] = raw.split(':').map(x => parseFloat(x));
      if (isFinite(a) && a > 0 && isFinite(b)) return b / a;
    }
    if (raw.includes('/')) {
      const [a, b] = raw.split('/').map(x => parseFloat(x));
      if (isFinite(a) && a > 0 && isFinite(b)) return b / a;
    }
    const n = parseFloat(raw);
    return isFinite(n) && n > 0 ? n : 1;
  };

  // pip lot size = potentialRisk / (stopLossPips * pipValuePerLot)
  const calcPipLotSize = (potentialRisk: number, stopLossPips: number, pipValuePerLot = 10) => {
    if (!stopLossPips || stopLossPips <= 0) return 0;
    return potentialRisk / (stopLossPips * pipValuePerLot);
  };

  const calcPotentialRisk = (balance: number, riskPercent: number) => {
    return balance * (riskPercent / 100);
  };

  const calcPotentialReward = (potentialRisk: number, rrValue: number) => {
    return potentialRisk * rrValue;
  };

  function mapLegacyRowToEnhanced(legacyRow: any, tradeNumber: number, defaults: any): CompoundRow {
    if (legacyRow && typeof legacyRow.runningBalance === 'number') {
      return {
        tradeNumber,
        runningBalance: legacyRow.runningBalance ?? legacyRow.newBalance ?? defaults.initialBalance,
        riskPercent: legacyRow.riskPercent ?? defaults.riskPercent ?? plannerSettings.riskPercent,
        stopLossPips: legacyRow.stopLossPips ?? defaults.defaultSL ?? plannerSettings.pipTarget,
        pipLotSize: legacyRow.pipLotSize ?? 0,
        rrString: legacyRow.rrString ?? defaults.defaultRR ?? plannerSettings.defaultRR,
        rrValue: parseRr(legacyRow.rrString ?? defaults.defaultRR ?? plannerSettings.defaultRR),
        potentialRisk: legacyRow.potentialRisk ?? 0,
        potentialReward: legacyRow.potentialReward ?? 0,
        pips: legacyRow.pips ?? 0,
        profit: legacyRow.profit ?? 0,
        endingBalance: legacyRow.endingBalance ?? legacyRow.newBalance ?? defaults.initialBalance,
        result: legacyRow.result ?? 'pending',
      };
    }

    const baseRunning = legacyRow?.newBalance ?? plannerSettings.initialBalance;
    const rp = plannerSettings.riskPercent;
    const sl = plannerSettings.defaultSL;
    const rr = plannerSettings.defaultRR;
    const potentialRisk = calcPotentialRisk(baseRunning, rp);
    const rrValue = parseRr(rr);
    const pipLotSize = calcPipLotSize(potentialRisk, sl);
    const potentialReward = calcPotentialReward(potentialRisk, rrValue);

    return {
      tradeNumber,
      runningBalance: baseRunning,
      riskPercent: rp,
      stopLossPips: sl,
      pipLotSize,
      rrString: rr,
      rrValue,
      potentialRisk,
      potentialReward,
      pips: legacyRow?.pips ?? 0,
      profit: legacyRow?.profit ?? 0,
      endingBalance: legacyRow?.newBalance ?? baseRunning,
      result: legacyRow?.result ?? 'pending',
    };
  }

  // Ensure table is extended by projecting optimistic wins until account goal met (or maxRows reached)
  const ensureExtendToGoal = (rows: CompoundRow[]) => {
    const maxRows = 400;
    const out = [...rows];
    // Determine last realized ending balance (apply results where present)
    let simulatedEnding = out.length > 0 ? out[out.length - 1].endingBalance : plannerSettings.initialBalance;

    // If there are pending rows at end, use the last non-pending ending as base for simulation
    const lastCompleted = out.slice().reverse().find(r => r.result !== 'pending');
    simulatedEnding = lastCompleted ? lastCompleted.endingBalance : (out[0]?.runningBalance ?? plannerSettings.initialBalance);

    // If there are rows after lastCompleted, we must consider those rows' runningBalance as base for next projected row
    // We'll set baseBalance to last known endingBalance from applying real results in recalcFromRowZero
    const appliedEnding = out.length > 0 ? out[out.length - 1].endingBalance : plannerSettings.initialBalance;
    simulatedEnding = appliedEnding;

    // Create projected rows (pending) assuming optimistic wins using planner defaults
    while (simulatedEnding < plannerSettings.goal && out.length < maxRows) {
      const tradeNumber = out.length + 1;
      const runningBalance = simulatedEnding; // start each projected trade from simulatedEnding
      const riskPercent = plannerSettings.riskPercent;
      const stopLossPips = plannerSettings.defaultSL;
      const rrString = plannerSettings.defaultRR;
      const rrValue = parseRr(rrString);
      const potentialRisk = calcPotentialRisk(runningBalance, riskPercent);
      const pipLotSize = calcPipLotSize(potentialRisk, stopLossPips);
      const potentialReward = calcPotentialReward(potentialRisk, rrValue);
      // For the projected simulation, assume a win to move simulatedEnding forward, but keep the row's result as pending
      simulatedEnding = simulatedEnding + potentialReward;

      const newRow: CompoundRow = {
        tradeNumber,
        runningBalance,
        riskPercent,
        stopLossPips,
        pipLotSize,
        rrString,
        rrValue,
        potentialRisk,
        potentialReward,
        pips: 0,
        profit: 0,
        endingBalance: runningBalance, // UI shows current balance until result applied
        result: 'pending',
      };

      out.push(newRow);
    }

    return out;
  };

  // Recalculate rows applying real results and recomputing subsequent fields
  const recalcFromRowZero = (rows: CompoundRow[]) => {
    if (!rows || rows.length === 0) return rows;
    const newRows: CompoundRow[] = [];
    let prevEnding = plannerSettings.initialBalance;

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const riskPercent = r.riskPercent ?? plannerSettings.riskPercent;
      const stopLossPips = r.stopLossPips ?? plannerSettings.defaultSL;
      const rrString = r.rrString ?? plannerSettings.defaultRR;
      const rrValue = parseRr(rrString);
      const potentialRisk = calcPotentialRisk(prevEnding, riskPercent);
      const pipLotSize = calcPipLotSize(potentialRisk, stopLossPips);
      const potentialReward = calcPotentialReward(potentialRisk, rrValue);

      let endingBalance = prevEnding;
      let profit = 0;

      if (r.result === 'win') {
        profit = potentialReward;
        endingBalance = prevEnding + potentialReward;
      } else if (r.result === 'loss') {
        profit = -potentialRisk;
        endingBalance = prevEnding - potentialRisk;
      } else {
        // pending: keep endingBalance equal to prevEnding
        profit = 0;
        endingBalance = prevEnding;
      }

      const newRow: CompoundRow = {
        tradeNumber: i + 1,
        runningBalance: prevEnding,
        riskPercent,
        stopLossPips,
        pipLotSize,
        rrString,
        rrValue,
        potentialRisk,
        potentialReward,
        pips: r.pips ?? 0,
        profit,
        endingBalance,
        result: r.result ?? 'pending',
      };

      newRows.push(newRow);
      prevEnding = endingBalance;
    }

    return newRows;
  };

  // Generate initial compound table (start projection from initial balance)
  const generateCompoundTable = () => {
    const table: CompoundRow[] = [];
    let runningBalance = Number(plannerSettings.initialBalance || 0);
    const maxRows = 200;

    for (let i = 0; i < maxRows && runningBalance < plannerSettings.goal; i++) {
      const tradeNumber = i + 1;
      const riskPercent = Number(plannerSettings.riskPercent ?? 1);
      const stopLossPips = Number(plannerSettings.defaultSL ?? plannerSettings.pipTarget ?? 20);
      const rrString = plannerSettings.defaultRR ?? '1:2';
      const rrValue = parseRr(rrString);

      const potentialRisk = calcPotentialRisk(runningBalance, riskPercent);
      const pipLotSize = calcPipLotSize(potentialRisk, stopLossPips);
      const potentialReward = calcPotentialReward(potentialRisk, rrValue);

      const row: CompoundRow = {
        tradeNumber,
        runningBalance,
        riskPercent,
        stopLossPips,
        pipLotSize,
        rrString,
        rrValue,
        potentialRisk,
        potentialReward,
        pips: 0,
        profit: 0,
        endingBalance: runningBalance,
        result: 'pending',
      };

      table.push(row);

      // optimistic projection for next running balance
      runningBalance = runningBalance + potentialReward;
    }

    const extended = ensureExtendToGoal(table);
    setGeneratedTable(extended);

    const compoundEntries = extended.map(row => ({
      ...row,
      lotSize: row.pipLotSize,
      newBalance: row.endingBalance,
    }));
    updateCompoundTable(compoundEntries);
  };

  // Record a win/loss for a trade and then recalc + auto-extend to goal
  const recordResult = (tradeNumber: number, result: 'win' | 'loss') => {
    const current = [...generatedTable];
    const idx = current.findIndex(r => r.tradeNumber === tradeNumber);
    if (idx === -1) return;

    // Ensure table is recalculated from zero first
    const before = recalcFromRowZero(current);

    // Update the chosen row's result
    before[idx] = { ...before[idx], result };

    // Recompute applying results
    const regenerated = recalcFromRowZero(before);

    // Now ensure we have enough projected rows to hit goal (auto-extend)
    const extended = ensureExtendToGoal(regenerated);

    setGeneratedTable(extended);

    // Persist adapted entries
    const compoundEntries = extended.map(row => ({
      ...row,
      lotSize: row.pipLotSize,
      newBalance: row.endingBalance,
    }));
    updateCompoundTable(compoundEntries);

    // Update shared currentBalance to last completed trade ending
    const lastCompleted = extended.filter(r => r.result !== 'pending').pop();
    if (lastCompleted) {
      updateSettings({ currentBalance: lastCompleted.endingBalance });
    }
  };

  const handleReset = () => {
    resetCompoundTable();
    setGeneratedTable([]);
    updateSettings({ currentBalance: plannerSettings.initialBalance });
  };

  // Called when user edits any field in a row (riskPercent, stopLossPips, rrString)
  const handleRowFieldChange = (index: number, updates: Partial<CompoundRow>) => {
    const copy = [...generatedTable];
    copy[index] = { ...copy[index], ...updates };
    // Recompute applying any past results and using updated row values
    const recomputed = recalcFromRowZero(copy);
    const extended = ensureExtendToGoal(recomputed);
    setGeneratedTable(extended);

    const compoundEntries = extended.map(row => ({
      ...row,
      lotSize: row.pipLotSize,
      newBalance: row.endingBalance,
    }));
    updateCompoundTable(compoundEntries);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(Number(value || 0));
  };

  const estimatedTrades = (() => {
    try {
      if (!plannerSettings.initialBalance || !plannerSettings.goal) return 0;
      const rp = plannerSettings.riskPercent;
      const rrMult = parseRr(plannerSettings.defaultRR);
      const avgGrowth = (rp / 100) * rrMult;
      if (avgGrowth <= 0) return 0;
      return Math.ceil(Math.log(plannerSettings.goal / plannerSettings.initialBalance) / Math.log(1 + avgGrowth));
    } catch {
      return 0;
    }
  })();

  return (
    <Layout>
      <div className="space-y-6">
        <div className="grid lg:grid-cols-3 gap-6">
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
                <Label htmlFor="defaultSL">Default Stop-Loss (pips)</Label>
                <Input
                  id="defaultSL"
                  type="number"
                  value={plannerSettings.defaultSL}
                  onChange={e => setPlannerSettings(prev => ({
                    ...prev,
                    defaultSL: parseFloat(e.target.value) || 1
                  }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="defaultRR">Default Risk:Reward (e.g. 1:2)</Label>
                <Input
                  id="defaultRR"
                  type="text"
                  value={plannerSettings.defaultRR}
                  onChange={e => setPlannerSettings(prev => ({
                    ...prev,
                    defaultRR: e.target.value || '1:2'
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

              <div className="pt-4 border-t border-border">
                <h4 className="text-sm font-medium mb-3 text-muted-foreground">Projections</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Est. Trades to Goal</span>
                    <span className="font-mono font-medium">{estimatedTrades}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Risk per Trade</span>
                    <span className="font-mono font-medium">{formatCurrency(plannerSettings.initialBalance * (plannerSettings.riskPercent / 100))}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">First Lot Size</span>
                    <span className="font-mono font-medium">{(() => {
                      const riskAmt = calcPotentialRisk(plannerSettings.initialBalance, plannerSettings.riskPercent);
                      return Math.round(calcPipLotSize(riskAmt, plannerSettings.defaultSL) * 100) / 100;
                    })()}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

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
                        <TableHead className="w-12">#</TableHead>
                        <TableHead>Running Balance</TableHead>
                        <TableHead>Risk %</TableHead>
                        <TableHead>SL (pips)</TableHead>
                        <TableHead>Lot Size</TableHead>
                        <TableHead>R:R</TableHead>
                        <TableHead>Potential Risk</TableHead>
                        <TableHead>Potential Reward</TableHead>
                        <TableHead>Ending Balance</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {generatedTable.map((entry, idx) => {
                        const prevBalance = idx === 0 ? plannerSettings.initialBalance : generatedTable[idx - 1]?.endingBalance ?? plannerSettings.initialBalance;
                        const isNextPending = entry.result === 'pending' && (idx === 0 || generatedTable[idx - 1]?.result !== 'pending');

                        return (
                          <TableRow key={entry.tradeNumber} className={isNextPending ? 'bg-primary/5 border-l-2 border-l-primary' : ''}>
                            <TableCell className="font-mono">{entry.tradeNumber}</TableCell>

                            <TableCell className="font-mono">{formatCurrency(entry.runningBalance ?? prevBalance)}</TableCell>

                            <TableCell className="font-mono">
                              <Input
                                type="number"
                                value={entry.riskPercent}
                                onChange={(e) => handleRowFieldChange(idx, { riskPercent: Number(e.target.value) || 0 })}
                                className="w-20"
                              />
                            </TableCell>

                            <TableCell className="font-mono">
                              <Input
                                type="number"
                                value={entry.stopLossPips}
                                onChange={(e) => handleRowFieldChange(idx, { stopLossPips: Number(e.target.value) || 1 })}
                                className="w-20"
                              />
                            </TableCell>

                            <TableCell className="font-mono">{Number(entry.pipLotSize ?? 0).toFixed(4)}</TableCell>

                            <TableCell className="font-mono">
                              <Input
                                type="text"
                                value={entry.rrString}
                                onChange={(e) => handleRowFieldChange(idx, { rrString: e.target.value || plannerSettings.defaultRR })}
                                className="w-24"
                              />
                            </TableCell>

                            <TableCell className="font-mono">{formatCurrency(entry.potentialRisk ?? 0)}</TableCell>

                            <TableCell className="font-mono">{formatCurrency(entry.potentialReward ?? 0)}</TableCell>

                            <TableCell className="font-mono">{entry.result !== 'pending' ? formatCurrency(entry.endingBalance) : formatCurrency(prevBalance)}</TableCell>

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
                                <span className={`text-xs font-medium ${entry.result === 'win' ? 'text-success' : 'text-destructive'}`}>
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
                  <p className="text-muted-foreground mb-4">Configure your settings and generate a compounding plan</p>
                  <Button onClick={generateCompoundTable}>Generate Plan</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}

import { Layout } from '@/components/Layout';
import { useTrading } from '@/context/TradingContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useState, useMemo } from 'react';
import { Calculator, DollarSign, TrendingUp, Target, AlertTriangle } from 'lucide-react';

const PAIRS_PIP_VALUE: Record<string, number> = {
  'EUR/USD': 10,
  'GBP/USD': 10,
  'AUD/USD': 10,
  'NZD/USD': 10,
  'USD/JPY': 9.1,
  'USD/CHF': 10.8,
  'USD/CAD': 7.4,
  'EUR/GBP': 12.5,
  'EUR/JPY': 9.1,
  'GBP/JPY': 9.1,
  'XAU/USD': 1,
  'BTC/USD': 1,
  'ETH/USD': 1,
};

export default function PipCalculator() {
  const { settings } = useTrading();
  
  const [inputs, setInputs] = useState({
    pair: 'EUR/USD',
    balance: settings.currentBalance.toString(),
    riskPercent: settings.riskPercent.toString(),
    stopLossPips: '20',
    takeProfitPips: '40',
  });

  const calculations = useMemo(() => {
    const balance = parseFloat(inputs.balance) || 0;
    const riskPercent = parseFloat(inputs.riskPercent) || 0;
    const stopLossPips = parseFloat(inputs.stopLossPips) || 1;
    const takeProfitPips = parseFloat(inputs.takeProfitPips) || 0;
    const pipValuePerLot = PAIRS_PIP_VALUE[inputs.pair] || 10;

    const riskAmount = balance * (riskPercent / 100);
    const pipValue = riskAmount / stopLossPips;
    const lotSize = pipValue / pipValuePerLot;
    const rewardAmount = pipValue * takeProfitPips;
    const riskRewardRatio = takeProfitPips > 0 ? takeProfitPips / stopLossPips : 0;

    return {
      riskAmount: riskAmount.toFixed(2),
      pipValue: pipValue.toFixed(2),
      lotSize: lotSize.toFixed(2),
      rewardAmount: rewardAmount.toFixed(2),
      riskRewardRatio: riskRewardRatio.toFixed(2),
    };
  }, [inputs]);

  const formatCurrency = (value: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(parseFloat(value));
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="grid md:grid-cols-2 gap-6">
          {/* Input Form */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Calculator className="w-5 h-5 text-primary" />
                Pip Calculator
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="pair">Currency Pair</Label>
                <Select
                  value={inputs.pair}
                  onValueChange={value => setInputs(prev => ({ ...prev, pair: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(PAIRS_PIP_VALUE).map(pair => (
                      <SelectItem key={pair} value={pair}>{pair}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="balance">Account Balance ($)</Label>
                <Input
                  id="balance"
                  type="number"
                  value={inputs.balance}
                  onChange={e => setInputs(prev => ({ ...prev, balance: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="risk">Risk Percentage (%)</Label>
                <Input
                  id="risk"
                  type="number"
                  step="0.1"
                  value={inputs.riskPercent}
                  onChange={e => setInputs(prev => ({ ...prev, riskPercent: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="stopLoss">Stop Loss (pips)</Label>
                <Input
                  id="stopLoss"
                  type="number"
                  value={inputs.stopLossPips}
                  onChange={e => setInputs(prev => ({ ...prev, stopLossPips: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="takeProfit">Take Profit (pips)</Label>
                <Input
                  id="takeProfit"
                  type="number"
                  value={inputs.takeProfitPips}
                  onChange={e => setInputs(prev => ({ ...prev, takeProfitPips: e.target.value }))}
                />
              </div>
            </CardContent>
          </Card>

          {/* Results */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                Calculation Results
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ResultCard
                icon={<DollarSign className="w-5 h-5 text-primary" />}
                label="Lot Size"
                value={calculations.lotSize}
                suffix="lots"
                highlight
              />
              
              <ResultCard
                icon={<TrendingUp className="w-5 h-5 text-success" />}
                label="Pip Value"
                value={formatCurrency(calculations.pipValue)}
                suffix="per pip"
              />

              <ResultCard
                icon={<AlertTriangle className="w-5 h-5 text-destructive" />}
                label="Risk Amount"
                value={formatCurrency(calculations.riskAmount)}
                suffix={`(${inputs.riskPercent}%)`}
                danger
              />

              <ResultCard
                icon={<Target className="w-5 h-5 text-success" />}
                label="Potential Reward"
                value={formatCurrency(calculations.rewardAmount)}
                suffix=""
                success
              />

              <ResultCard
                icon={<Target className="w-5 h-5 text-primary" />}
                label="Risk:Reward Ratio"
                value={`1:${calculations.riskRewardRatio}`}
                suffix=""
              />
            </CardContent>
          </Card>
        </div>

        {/* Quick Reference */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-lg">Pip Value Reference (per Standard Lot)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {Object.entries(PAIRS_PIP_VALUE).map(([pair, value]) => (
                <div
                  key={pair}
                  className={`p-3 rounded-lg bg-secondary/50 ${inputs.pair === pair ? 'border border-primary' : ''}`}
                >
                  <p className="font-medium text-sm">{pair}</p>
                  <p className="text-xs text-muted-foreground">${value}/pip</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

function ResultCard({
  icon,
  label,
  value,
  suffix,
  highlight = false,
  success = false,
  danger = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  suffix: string;
  highlight?: boolean;
  success?: boolean;
  danger?: boolean;
}) {
  return (
    <div className={`p-4 rounded-lg ${
      highlight ? 'bg-primary/10 border border-primary/30' :
      success ? 'bg-success/10 border border-success/30' :
      danger ? 'bg-destructive/10 border border-destructive/30' :
      'bg-secondary/50'
    }`}>
      <div className="flex items-center gap-3">
        {icon}
        <div className="flex-1">
          <p className="text-sm text-muted-foreground">{label}</p>
          <div className="flex items-baseline gap-2">
            <p className={`text-xl font-bold font-mono ${
              highlight ? 'text-primary' :
              success ? 'text-success' :
              danger ? 'text-destructive' :
              'text-foreground'
            }`}>
              {value}
            </p>
            {suffix && <span className="text-sm text-muted-foreground">{suffix}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

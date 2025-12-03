import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface Trade {
  id: string;
  date: string;
  pair: string;
  entry: number;
  stopLoss: number;
  takeProfit: number;
  riskPercent: number;
  pips: number;
  result: 'win' | 'loss';
  notes: string;
  profit: number;
  balanceAfter: number;
}

export interface CompoundEntry {
  tradeNumber: number;
  lotSize: number;
  pips: number;
  profit: number;
  newBalance: number;
  result: 'win' | 'loss' | 'pending';
}

export interface UserSettings {
  name: string;
  country: string;
  initialBalance: number;
  currentBalance: number;
  riskPercent: number;
  pipTarget: number;
  goal: number;
}

interface TradingContextType {
  settings: UserSettings;
  trades: Trade[];
  compoundTable: CompoundEntry[];
  updateSettings: (settings: Partial<UserSettings>) => void;
  addTrade: (trade: Omit<Trade, 'id'>) => void;
  deleteTrade: (id: string) => void;
  updateCompoundTable: (table: CompoundEntry[]) => void;
  recordCompoundTrade: (result: 'win' | 'loss', pips: number) => void;
  resetCompoundTable: () => void;
  getStats: () => {
    totalPips: number;
    winRate: number;
    tradesCompleted: number;
    tradesRemaining: number;
    progressPercent: number;
  };
}

const defaultSettings: UserSettings = {
  name: 'Trader',
  country: 'United States',
  initialBalance: 1000,
  currentBalance: 1000,
  riskPercent: 2,
  pipTarget: 20,
  goal: 10000,
};

const TradingContext = createContext<TradingContextType | undefined>(undefined);

export function TradingProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<UserSettings>(() => {
    const saved = localStorage.getItem('frx-settings');
    return saved ? JSON.parse(saved) : defaultSettings;
  });

  const [trades, setTrades] = useState<Trade[]>(() => {
    const saved = localStorage.getItem('frx-trades');
    return saved ? JSON.parse(saved) : [];
  });

  const [compoundTable, setCompoundTable] = useState<CompoundEntry[]>(() => {
    const saved = localStorage.getItem('frx-compound');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('frx-settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('frx-trades', JSON.stringify(trades));
  }, [trades]);

  useEffect(() => {
    localStorage.setItem('frx-compound', JSON.stringify(compoundTable));
  }, [compoundTable]);

  const updateSettings = (newSettings: Partial<UserSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  const addTrade = (trade: Omit<Trade, 'id'>) => {
    const newTrade: Trade = {
      ...trade,
      id: crypto.randomUUID(),
    };
    setTrades(prev => [newTrade, ...prev]);
    updateSettings({ currentBalance: trade.balanceAfter });
  };

  const deleteTrade = (id: string) => {
    setTrades(prev => prev.filter(t => t.id !== id));
  };

  const updateCompoundTable = (table: CompoundEntry[]) => {
    setCompoundTable(table);
  };

  const recordCompoundTrade = (result: 'win' | 'loss', pips: number) => {
    const lastEntry = compoundTable.find(e => e.result === 'pending');
    if (!lastEntry) return;

    const balance = lastEntry.tradeNumber === 1 
      ? settings.initialBalance 
      : compoundTable[lastEntry.tradeNumber - 2]?.newBalance || settings.initialBalance;
    
    const riskAmount = balance * (settings.riskPercent / 100);
    const pipValue = riskAmount / settings.pipTarget;
    const profit = result === 'win' ? pipValue * pips : -pipValue * pips;
    const newBalance = balance + profit;

    const updatedTable = compoundTable.map(entry => {
      if (entry.tradeNumber === lastEntry.tradeNumber) {
        return {
          ...entry,
          pips: result === 'win' ? pips : -pips,
          profit,
          newBalance,
          result,
        };
      }
      return entry;
    });

    setCompoundTable(updatedTable);
    updateSettings({ currentBalance: newBalance });
  };

  const resetCompoundTable = () => {
    setCompoundTable([]);
  };

  const getStats = () => {
    const wins = trades.filter(t => t.result === 'win').length;
    const totalTrades = trades.length;
    const totalPips = trades.reduce((sum, t) => sum + t.pips, 0);
    const winRate = totalTrades > 0 ? (wins / totalTrades) * 100 : 0;
    
    const progressPercent = Math.min(
      ((settings.currentBalance - settings.initialBalance) / (settings.goal - settings.initialBalance)) * 100,
      100
    );

    const avgProfitPerTrade = totalTrades > 0 
      ? (settings.currentBalance - settings.initialBalance) / totalTrades 
      : settings.initialBalance * (settings.riskPercent / 100);
    
    const remainingProfit = settings.goal - settings.currentBalance;
    const tradesRemaining = avgProfitPerTrade > 0 
      ? Math.ceil(remainingProfit / avgProfitPerTrade) 
      : Math.ceil(remainingProfit / (settings.initialBalance * (settings.riskPercent / 100)));

    return {
      totalPips,
      winRate,
      tradesCompleted: totalTrades,
      tradesRemaining: Math.max(0, tradesRemaining),
      progressPercent: Math.max(0, progressPercent),
    };
  };

  return (
    <TradingContext.Provider value={{
      settings,
      trades,
      compoundTable,
      updateSettings,
      addTrade,
      deleteTrade,
      updateCompoundTable,
      recordCompoundTrade,
      resetCompoundTable,
      getStats,
    }}>
      {children}
    </TradingContext.Provider>
  );
}

export function useTrading() {
  const context = useContext(TradingContext);
  if (!context) {
    throw new Error('useTrading must be used within a TradingProvider');
  }
  return context;
}

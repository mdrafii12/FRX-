import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { TradingProvider } from "./context/TradingContext";
import Index from "./pages/Index";
import CompoundPlanner from "./pages/CompoundPlanner";
import TradingJournal from "./pages/TradingJournal";
import PipCalculator from "./pages/PipCalculator";
import Charts from "./pages/Charts";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TradingProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/compound-planner" element={<CompoundPlanner />} />
            <Route path="/journal" element={<TradingJournal />} />
            <Route path="/calculator" element={<PipCalculator />} />
            <Route path="/charts" element={<Charts />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </TradingProvider>
  </QueryClientProvider>
);

export default App;

import { useState } from 'react';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { probeFirstReachable } from '@/lib/utils';

function TopRightOpenOtherDaily() {
  const [open, setOpen] = useState(false);
  const [val, setVal] = useState<string | null>(() => {
    try {
      const envVal = (import.meta.env.VITE_OTHER_APP_URL_OVERRIDE || '').trim();
      return envVal || (typeof window !== 'undefined' ? localStorage.getItem('OTHER_APP_URL_OVERRIDE') : null);
    } catch { return null; }
  });

  const handle = async () => {
    const OVERRIDE_KEY = 'OTHER_APP_URL_OVERRIDE';
    const override = typeof window !== 'undefined' ? localStorage.getItem(OVERRIDE_KEY) : null;
    const host = window.location.hostname;
    const candidates = [override, `http://${host}:5173`, `http://${host}:8081`, `http://${host}:3000`].filter(Boolean) as string[];
    const url = await probeFirstReachable(candidates, 1300, { excludeOrigins: [window.location.origin] });
    if (url) {
      try { localStorage.setItem(OVERRIDE_KEY, url); } catch {}
      window.open(url, '_blank', 'noopener');
      return;
    }
    setVal(override);
    setOpen(true);
  };

  return (
    <>
      <button
        aria-label="Open Time Tracker Plus"
        onClick={handle}
        className="fixed top-4 right-4 z-50 rounded bg-sky-600 px-3 py-1 text-sm font-medium text-white shadow hover:bg-sky-700"
      >
        Open Time Tracker
      </button>

      {val ? (
        <div className="fixed top-14 right-4 z-50 rounded-md bg-muted/40 px-3 py-1 text-xs text-muted-foreground">
          Open target: <a className="ml-1 text-white underline" href={val} target="_blank" rel="noreferrer">{val}</a>
          <button className="ml-3 text-xs opacity-80 hover:opacity-100" onClick={() => { try { localStorage.removeItem('OTHER_APP_URL_OVERRIDE'); setVal(null); } catch {} }}>Clear</button>
        </div>
      ) : null}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set Time Tracker URL</DialogTitle>
            <DialogDescription>Provide the full Time Tracker URL (include http:// or https://) to avoid browser prompts.</DialogDescription>
          </DialogHeader>
          <div className="pt-2">
            <input className="w-full rounded-md border px-3 py-2" placeholder="http://localhost:5173" value={val ?? ''} onChange={e => setVal(e.target.value)} />
          </div>
          <DialogFooter>
            <div className="flex gap-2">
              <button className="rounded-md bg-muted px-3 py-2 text-sm" onClick={() => setOpen(false)}>Cancel</button>
              <button className="rounded-md bg-primary px-3 py-2 text-sm text-white" onClick={() => {
                if (!val || !/^https?:\/\//.test(val.trim())) { alert('Enter a valid URL including http:// or https://'); return; }
                try { localStorage.setItem('OTHER_APP_URL_OVERRIDE', val.trim()); } catch {}
                setOpen(false);
                window.open(val.trim(), '_blank', 'noopener');
              }}>Save & Open</button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
        {/* quick switch to the other app (prefers saved full-URL; no browser prompt) */}
        <TopRightOpenOtherDaily />
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

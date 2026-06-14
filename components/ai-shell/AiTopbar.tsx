'use client';

import React from 'react';
import { Menu, PlusCircle, Store, Sparkles } from 'lucide-react';
import { useAiSocialStore } from '../../stores/useAiSocialStore';

interface AiTopbarProps {
  onMenuToggle: () => void;
  title?: string;
}

export default function AiTopbar({ onMenuToggle, title = 'Social Commerce AI Console' }: AiTopbarProps) {
  const sessionId = useAiSocialStore((state) => state.sessionId);
  const resetOrderSession = useAiSocialStore((state) => state.resetOrderSession);
  const storeId = typeof window !== 'undefined' ? localStorage.getItem('storeId') : null;

  const handleStartNewOrder = () => {
    if (confirm('Clear the current cart and start a fresh order draft? Chat history will stay visible.')) {
      resetOrderSession();
    }
  };

  return (
    <header className="flex h-16 flex-shrink-0 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-xl md:px-6">
      <div className="flex min-w-0 items-center gap-4">
        <button onClick={onMenuToggle} className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden">
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-base font-extrabold tracking-tight text-slate-950 md:text-lg">{title}</h2>
            <span className="hidden rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-blue-700 md:inline-flex">
              <Sparkles className="mr-1 h-3 w-3" /> Live parser
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-3 text-[11px] font-semibold text-slate-400">
            {storeId && (
              <span className="inline-flex items-center gap-1">
                <Store className="h-3 w-3" /> Store #{storeId}
              </span>
            )}
            {sessionId && <span className="hidden font-mono sm:inline">{sessionId}</span>}
          </div>
        </div>
      </div>

      <button
        onClick={handleStartNewOrder}
        className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-slate-200 transition hover:bg-slate-800"
      >
        <PlusCircle className="h-4 w-4" />
        New order
      </button>
    </header>
  );
}

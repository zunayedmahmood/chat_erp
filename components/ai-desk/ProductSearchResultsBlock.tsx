'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, PackagePlus, Search, Warehouse } from 'lucide-react';
import { formatCurrency } from '../../lib/formatters';

export default function ProductSearchResultsBlock({ block, onAddToDraft }: { block: any; onAddToDraft?: (product: any) => void }) {
  const products = Array.isArray(block.products) ? block.products : [];
  const [selectedId, setSelectedId] = useState<number | null>(block.selected_product_id || products[0]?.id || null);
  const selected = useMemo(() => products.find((p: any) => p.id === selectedId) || products[0], [products, selectedId]);

  return (
    <div className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Product search</p>
          <h4 className="mt-1 text-sm font-black text-slate-950">{block.query || block.title}</h4>
        </div>
        <div className="rounded-2xl bg-slate-950 p-2 text-white"><Search className="h-4 w-4" /></div>
      </div>

      {products.length === 0 ? (
        <div className="p-5 text-sm font-bold text-slate-500">No products matched this search.</div>
      ) : (
        <div className="grid gap-3 p-3">
          {products.map((product: any, index: number) => {
            const active = (product.id || product.product_id) === selectedId;
            return (
              <button
                key={`${product.id}-${index}`}
                onClick={() => setSelectedId(product.id || product.product_id)}
                className={`grid w-full grid-cols-[64px_1fr_auto] items-center gap-3 rounded-2xl border p-2 text-left transition ${active ? 'border-blue-300 bg-blue-50 ring-4 ring-blue-50' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'}`}
              >
                <div className="h-16 w-16 overflow-hidden rounded-2xl bg-slate-100">
                  {product.image ? <img src={product.image} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-slate-400"><Warehouse className="h-5 w-5" /></div>}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {active && <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-blue-600" />}
                    <p className="truncate text-sm font-black text-slate-950">{product.name}</p>
                  </div>
                  <p className="mt-1 text-[11px] font-bold text-slate-400">SKU {product.sku || '—'} · Stock {product.available_stock ?? product.stock_quantity ?? 0} · Match {product.match_score ?? 0}%</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black text-slate-950">{formatCurrency(product.price || 0)}</p>
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">#{index + 1}</p>
                </div>
              </button>
            );
          })}
          {selected && (
            <button onClick={() => onAddToDraft?.(selected)} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 py-2.5 text-xs font-black text-white shadow-lg shadow-slate-200 hover:bg-slate-800">
              <PackagePlus className="h-4 w-4" /> Add selected to active draft
            </button>
          )}
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, CreditCard, Loader2, ReceiptText } from 'lucide-react';
import apiClient from '../../lib/apiClient';
import { formatCurrency } from '../../lib/formatters';

export default function SocialOrderInvoiceBlock({ block, sessionId, onConfirmed }: { block: any; sessionId: string; onConfirmed?: (order: any) => void }) {
  const draft = block.draft || {};
  const validation = block.validation || {};
  const items = draft.items || [];
  const totals = draft.totals || {};
  const payment = draft.payment || {};
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const confirmOrder = async () => {
    setLoading(true);
    setMessage(null);
    setError(null);
    try {
      const preview = await apiClient.post('/ai-chat/social-commerce/preview', { session_id: sessionId, draft });
      const previewData = preview.data?.data || preview.data;
      const normalizedDraft = previewData.draft || draft;
      const token = previewData.confirm_token;
      const confirm = await apiClient.post('/ai-chat/social-commerce/confirm', { session_id: sessionId, draft: normalizedDraft, confirm_token: token });
      const order = confirm.data?.data?.order || confirm.data?.data || null;
      setMessage(confirm.data?.message || 'Order booked successfully.');
      onConfirmed?.(order);
    } catch (e: any) {
      setError(e.response?.data?.message || 'Order confirmation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-sm">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-950 p-4 text-white">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Invoice draft</p>
          <h4 className="mt-1 text-lg font-black">{draft.customer?.name || 'Social-commerce customer'}</h4>
          <p className="mt-1 text-xs font-semibold text-slate-300">{draft.customer?.phone || 'Phone missing'} · {draft.address?.city || 'City missing'}</p>
        </div>
        <ReceiptText className="h-6 w-6 text-blue-300" />
      </div>

      <div className="space-y-3 p-4">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Items</p>
          <div className="mt-2 space-y-2">
            {items.length === 0 ? <p className="text-sm font-bold text-slate-500">No items resolved yet.</p> : items.map((item: any, index: number) => (
              <div key={`${item.product_id || item.id}-${index}`} className="flex items-center justify-between gap-3 rounded-xl bg-white p-2 text-sm shadow-sm">
                <div className="min-w-0">
                  <p className="truncate font-black text-slate-950">{item.name}</p>
                  <p className="text-[11px] font-bold text-slate-400">Qty {item.quantity} · SKU {item.sku || '—'}</p>
                </div>
                <p className="font-black text-slate-950">{formatCurrency(Number(item.price || 0) * Number(item.quantity || 1))}</p>
              </div>
            ))}
          </div>
        </div>

        {payment?.splits?.length > 0 && (
          <div className="rounded-2xl border border-blue-100 bg-blue-50 p-3">
            <div className="mb-2 flex items-center gap-2 text-blue-800"><CreditCard className="h-4 w-4" /><p className="text-xs font-black uppercase tracking-wider">Payment split</p></div>
            <div className="space-y-1.5">
              {payment.splits.map((split: any, index: number) => (
                <div key={index} className="flex justify-between rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-700">
                  <span>{split.method_name || split.method_alias || 'Method'} {split.transaction_reference ? `· ${split.transaction_reference}` : ''}</span>
                  <span>{formatCurrency(Number(split.amount || 0))}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-2xl bg-slate-950 p-4 text-white">
          <Line label="Subtotal" value={totals.subtotal} />
          <Line label="Discount" value={-(totals.discount || 0)} />
          <Line label="Shipping" value={totals.shipping} />
          <Line label="VAT" value={totals.vat} />
          <div className="mt-3 border-t border-white/10 pt-3">
            <div className="flex items-end justify-between"><span className="text-sm font-bold text-slate-300">Total</span><span className="text-2xl font-black">{formatCurrency(Number(totals.total || 0))}</span></div>
            <div className="mt-1 flex justify-between text-xs font-bold text-slate-300"><span>Due</span><span>{formatCurrency(Number(totals.due_amount || 0))}</span></div>
          </div>
        </div>

        {!validation.is_valid && <div className="flex gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-800"><AlertTriangle className="h-4 w-4 flex-shrink-0" /> Complete missing fields before confirmation.</div>}
        {message && <div className="flex gap-2 rounded-2xl border border-emerald-100 bg-emerald-50 p-3 text-xs font-bold text-emerald-700"><CheckCircle2 className="h-4 w-4" /> {message}</div>}
        {error && <div className="rounded-2xl border border-rose-100 bg-rose-50 p-3 text-xs font-bold text-rose-700">{error}</div>}
        <button disabled={loading || !validation.is_valid} onClick={confirmOrder} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3 text-sm font-black text-white shadow-lg shadow-blue-100 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Confirm order
        </button>
      </div>
    </div>
  );
}

function Line({ label, value }: { label: string; value: any }) {
  return <div className="flex justify-between py-1 text-sm font-bold text-slate-300"><span>{label}</span><span>{formatCurrency(Number(value || 0))}</span></div>;
}

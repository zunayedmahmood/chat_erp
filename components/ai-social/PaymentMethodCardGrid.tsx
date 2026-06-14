'use client';

import React, { useEffect, useState } from 'react';
import { Banknote, CreditCard, Landmark, Loader2, ShieldCheck, Wallet } from 'lucide-react';
import apiClient from '../../lib/apiClient';
import { useAiSocialStore } from '../../stores/useAiSocialStore';
import { PaymentMethod } from '../../types/deshio';
import { formatCurrency } from '../../lib/formatters';

export default function PaymentMethodCardGrid() {
  const { paymentDraft, totals, updatePayment } = useAiSocialStore();
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchMethods() {
      setLoading(true);
      try {
        const response = await apiClient.get('/payment-methods?customer_type=retail');
        const payload = response.data?.data || response.data || [];
        const normalized = Array.isArray(payload) ? payload : [];
        setMethods(normalized.length > 0 ? normalized : fallbackMethods);
      } catch {
        setMethods(fallbackMethods);
      } finally {
        setLoading(false);
      }
    }
    fetchMethods();
  }, []);

  const handleSelectMethod = (method: PaymentMethod) => {
    updatePayment({ method_id: method.id, method_name: method.name, option: method.code === 'cod' ? 'cod' : paymentDraft.option || 'full' });
  };

  const getMethodIcon = (code: string) => {
    if (['cash', 'cod'].includes(code)) return Banknote;
    if (['bkash', 'rocket', 'nogod'].includes(code)) return Wallet;
    if (code === 'bank_transfer') return Landmark;
    return CreditCard;
  };

  const optionCards = [
    { key: 'full' as const, label: 'Full paid', caption: 'Receive complete payment now' },
    { key: 'advance' as const, label: 'Advance', caption: 'Partial paid, balance due' },
    { key: 'cod' as const, label: 'COD', caption: 'Collect during delivery' },
  ];

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-slate-400">Payment setup</p>
            <h3 className="mt-1 text-xl font-black tracking-tight text-slate-950">Choose collection method</h3>
            <p className="mt-1 text-sm font-medium text-slate-500">These details are included in the Laravel AI preview payload.</p>
          </div>
          <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
            <ShieldCheck className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {loading ? (
          <div className="flex h-32 items-center justify-center gap-2 text-sm font-bold text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" /> Loading payment methods...
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {methods.map((method) => {
              const Icon = getMethodIcon(method.code);
              const selected = String(paymentDraft.method_id) === String(method.id);
              return (
                <button
                  key={method.id}
                  onClick={() => handleSelectMethod(method)}
                  className={`rounded-3xl border p-4 text-left transition ${
                    selected ? 'border-blue-200 bg-blue-50 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`rounded-2xl p-3 ${selected ? 'bg-white text-blue-700 shadow-sm' : 'bg-slate-100 text-slate-500'}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-black text-slate-950">{method.name}</p>
                      <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">{method.type || method.code}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-6 rounded-3xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-black uppercase tracking-wider text-slate-400">Payment option</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {optionCards.map((option) => {
              const active = paymentDraft.option === option.key;
              return (
                <button
                  key={option.key}
                  onClick={() => updatePayment({ option: option.key, advance_amount: option.key === 'advance' ? paymentDraft.advance_amount || 0 : 0 })}
                  className={`rounded-2xl border p-3 text-left transition ${active ? 'border-slate-950 bg-white shadow-sm' : 'border-slate-200 bg-white/60 text-slate-500 hover:bg-white'}`}
                >
                  <p className="text-xs font-black text-slate-950">{option.label}</p>
                  <p className="mt-1 text-[10px] font-semibold leading-4 text-slate-400">{option.caption}</p>
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-black uppercase tracking-wider text-slate-500">Advance amount</span>
              <input
                type="number"
                min="0"
                value={paymentDraft.advance_amount || ''}
                onChange={(e) => updatePayment({ advance_amount: Math.max(0, Number(e.target.value) || 0), option: 'advance' })}
                placeholder="0"
                className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-black outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-black uppercase tracking-wider text-slate-500">Transaction reference</span>
              <input
                value={paymentDraft.transaction_reference || ''}
                onChange={(e) => updatePayment({ transaction_reference: e.target.value })}
                placeholder="TRX / bank ref"
                className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-bold outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50"
              />
            </label>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-100 bg-slate-50 p-5">
        <div className="rounded-3xl bg-slate-950 p-5 text-white shadow-xl shadow-slate-200">
          <div className="flex items-center justify-between text-sm font-bold text-slate-300">
            <span>Payable total</span>
            <span className="text-2xl font-black text-white">{formatCurrency(totals.total)}</span>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-sm font-bold text-slate-300">
            <span>Due after advance</span>
            <span>{formatCurrency(totals.due_amount)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const fallbackMethods: PaymentMethod[] = [
  { id: 1, name: 'Cash on Delivery', code: 'cod', type: 'cash', is_active: true },
  { id: 2, name: 'bKash Mobile', code: 'bkash', type: 'mobile_banking', is_active: true },
  { id: 3, name: 'SSLCommerz Gateway', code: 'sslcommerz', type: 'gateway', is_active: true },
  { id: 4, name: 'Bank Transfer', code: 'bank_transfer', type: 'bank', is_active: true },
];

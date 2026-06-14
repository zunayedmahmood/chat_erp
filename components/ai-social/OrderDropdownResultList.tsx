'use client';

import React, { useState } from 'react';
import { ArrowRight, Calendar, Search } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../../lib/formatters';

interface OrderDropdownResultListProps {
  orders: any[];
  onSelectOrder?: (order: any) => void;
}

export default function OrderDropdownResultList({ orders, onSelectOrder }: OrderDropdownResultListProps) {
  const [filterRange, setFilterRange] = useState<'all' | '7days' | '30days'>('all');
  const [searchVal, setSearchVal] = useState('');

  const activeOrders = orders.filter((order) => {
    const needle = searchVal.toLowerCase();
    const matchesSearch =
      String(order.order_number || order.id).toLowerCase().includes(needle) ||
      String(order.customer?.name || '').toLowerCase().includes(needle) ||
      String(order.customer?.phone || '').toLowerCase().includes(needle);
    if (!matchesSearch) return false;
    if (filterRange === 'all') return true;
    const diffDays = (Date.now() - new Date(order.created_at || Date.now()).getTime()) / (1000 * 60 * 60 * 24);
    return filterRange === '7days' ? diffDays <= 7 : diffDays <= 30;
  });

  return (
    <div className="w-full max-w-2xl overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-xl shadow-slate-200/70">
      <div className="border-b border-slate-200 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-slate-400">Order results</p>
            <h3 className="text-lg font-black tracking-tight text-slate-950">{orders.length} matching orders</h3>
          </div>
          <div className="rounded-2xl bg-blue-50 p-3 text-blue-700">
            <Calendar className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="space-y-4 p-5">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={searchVal} onChange={(e) => setSearchVal(e.target.value)} placeholder="Search order/customer" className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm font-semibold outline-none focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-50" />
          </div>
          <div className="flex rounded-2xl bg-slate-100 p-1">
            {(['all', '7days', '30days'] as const).map((range) => (
              <button key={range} onClick={() => setFilterRange(range)} className={`rounded-xl px-3 py-2 text-[10px] font-black uppercase tracking-wider ${filterRange === range ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500'}`}>
                {range === 'all' ? 'All' : range === '7days' ? '7d' : '30d'}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-72 space-y-2 overflow-y-auto">
          {activeOrders.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center text-sm font-bold text-slate-400">No orders match these filters.</div>
          ) : (
            activeOrders.map((order) => (
              <button key={order.id} onClick={() => onSelectOrder?.(order)} className="flex w-full items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-blue-200 hover:bg-blue-50">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-black text-slate-950">#{order.order_number || `ORD-${order.id}`}</p>
                    <StatusBadge status={order.status || 'pending'} />
                  </div>
                  <p className="mt-1 text-[11px] font-bold text-slate-400">{formatDateTime(order.created_at)} · {order.customer?.name || 'Customer'}</p>
                </div>
                <div className="flex flex-shrink-0 items-center gap-3 text-right">
                  <div>
                    <p className="text-sm font-black text-slate-950">{formatCurrency(order.total_amount || order.total || order.amount)}</p>
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{order.payment_status || 'Unpaid'}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-950 p-2 text-white">
                    <ArrowRight className="h-4 w-4" />
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const cls = normalized.includes('deliver') || normalized.includes('complete')
    ? 'bg-emerald-50 text-emerald-700'
    : normalized.includes('cancel')
      ? 'bg-rose-50 text-rose-700'
      : 'bg-amber-50 text-amber-700';
  return <span className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider ${cls}`}>{status}</span>;
}

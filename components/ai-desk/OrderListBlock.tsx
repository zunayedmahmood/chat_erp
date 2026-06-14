'use client';

import React, { useState } from 'react';
import { ChevronDown, Printer, ReceiptText } from 'lucide-react';
import { formatCurrency } from '../../lib/formatters';

export default function OrderListBlock({ block }: { block: any }) {
  const orders = Array.isArray(block.orders) ? block.orders : [];
  const [openId, setOpenId] = useState<number | string | null>(orders[0]?.id || null);
  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  const rootBase = apiBase.replace(/\/api\/?$/, '');

  return (
    <div className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Orders</p>
          <h4 className="mt-1 text-sm font-black text-slate-950">{block.title || 'Matching Orders'}</h4>
        </div>
        <ReceiptText className="h-5 w-5 text-blue-600" />
      </div>
      <div className="divide-y divide-slate-100">
        {orders.length === 0 ? <div className="p-5 text-sm font-bold text-slate-500">No orders found.</div> : orders.map((order: any) => {
          const id = order.id || order.order_id || order.order_number;
          const open = openId === id;
          const customer = order.customer?.name || order.customer_name || order.customer?.phone || 'Customer';
          const total = order.total_amount ?? order.total ?? order.amount ?? 0;
          return (
            <div key={id} className="bg-white">
              <button onClick={() => setOpenId(open ? null : id)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="truncate text-sm font-black text-slate-950">{order.order_number || `Order #${id}`}</p>
                  <p className="mt-0.5 text-[11px] font-bold text-slate-400">{customer} · {order.status || 'pending'} · {order.payment_status || 'unpaid'}</p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-sm font-black text-slate-950">{formatCurrency(Number(total))}</p>
                  <ChevronDown className={`h-4 w-4 text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
                </div>
              </button>
              {open && (
                <div className="border-t border-slate-100 bg-slate-50 px-4 py-3">
                  <div className="grid gap-2 text-xs font-semibold text-slate-600 sm:grid-cols-2">
                    <p>Phone: {order.customer?.phone || order.phone || '—'}</p>
                    <p>Created: {order.created_at || order.order_date || '—'}</p>
                    <p>Paid: {formatCurrency(Number(order.paid_amount || 0))}</p>
                    <p>Due: {formatCurrency(Number(order.outstanding_amount || order.due_amount || 0))}</p>
                  </div>
                  {id && <a href={`${rootBase}/api/ai-chat/invoice/${id}/pdf`} target="_blank" className="mt-3 inline-flex items-center gap-2 rounded-xl bg-slate-950 px-3 py-2 text-xs font-black text-white"><Printer className="h-3.5 w-3.5" /> Print invoice</a>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

'use client';

import React from 'react';
import ProductSearchResultsBlock from './ProductSearchResultsBlock';
import OrderListBlock from './OrderListBlock';
import SocialOrderInvoiceBlock from './SocialOrderInvoiceBlock';
import { AiDeskBlock } from '../../types/ai-desk';

export default function AiDeskBlockRenderer({ block, sessionId, onAddProduct, onConfirmed }: { block: AiDeskBlock; sessionId: string; onAddProduct?: (product: any) => void; onConfirmed?: (order: any) => void; key?: any }) {
  if (block.type === 'assistant_text') {
    return <div className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold leading-6 text-slate-700 shadow-sm">{block.text}</div>;
  }
  if (block.type === 'product_search_results') {
    return <ProductSearchResultsBlock block={block} onAddToDraft={onAddProduct} />;
  }
  if (block.type === 'order_list') {
    return <OrderListBlock block={block} />;
  }
  if (block.type === 'social_order_invoice') {
    return <SocialOrderInvoiceBlock block={block} sessionId={sessionId} onConfirmed={onConfirmed} />;
  }
  if (block.type === 'payment_split') {
    const splits = block.payment?.splits || [];
    return <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4"><p className="text-xs font-black uppercase tracking-wider text-blue-700">Payment split</p><div className="mt-2 space-y-2">{splits.map((split: any, index: number) => <div key={index} className="flex justify-between rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-700"><span>{split.method_name || split.method_alias}</span><span>৳{Number(split.amount || 0).toLocaleString()}</span></div>)}</div></div>;
  }
  if (block.type === 'customer_card') {
    return <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-black uppercase tracking-wider text-slate-400">Customer</p><h4 className="mt-1 text-lg font-black text-slate-950">{block.customer?.name || 'No customer found'}</h4><p className="text-sm font-semibold text-slate-500">{block.customer?.phone || ''}</p></div>;
  }
  if (block.type === 'missing_fields') {
    return <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4"><p className="text-xs font-black uppercase tracking-wider text-amber-700">Missing information</p><ul className="mt-2 space-y-1 text-sm font-bold text-amber-800">{(block.fields || []).map((field: any) => <li key={field.field_key}>• {field.label || field.field_key}</li>)}</ul></div>;
  }
  if (block.type === 'intent_library') {
    return <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-black uppercase tracking-wider text-slate-400">Intent library</p><div className="mt-3 grid gap-3 md:grid-cols-2">{Object.entries(block.hierarchy || {}).map(([key, group]: any) => <div key={key} className="rounded-2xl bg-slate-50 p-3"><p className="font-black text-slate-950">{group.label}</p><ul className="mt-2 space-y-1 text-xs font-semibold text-slate-500">{Object.keys(group.children || {}).map((intent) => <li key={intent}>{intent}</li>)}</ul></div>)}</div></div>;
  }
  if (block.type === 'error_card') {
    return <div className="rounded-2xl border border-rose-100 bg-rose-50 p-4 text-sm font-bold text-rose-700">{block.text}</div>;
  }
  return null;
}

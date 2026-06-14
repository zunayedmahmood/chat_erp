'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Boxes, BrainCircuit, HelpCircle, Loader2, PackageSearch, RefreshCw, Send, ShoppingCart, Sparkles } from 'lucide-react';
import apiClient from '../../lib/apiClient';
import { AiDeskContext, AiDeskMessage } from '../../types/ai-desk';
import AiDeskBlockRenderer from './AiDeskBlockRenderer';
import { formatCurrency } from '../../lib/formatters';

const STORAGE_KEY = 'deshioAiDesk.session.v1';

type StoredSession = { sessionId: string; messages: AiDeskMessage[]; context: AiDeskContext; draft: any };

function makeId(prefix = 'msg') {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export default function AiDeskWorkspace() {
  const [sessionId, setSessionId] = useState('');
  const [messages, setMessages] = useState<AiDeskMessage[]>([]);
  const [context, setContext] = useState<AiDeskContext>({ active_task: 'none' });
  const [draft, setDraft] = useState<any>({ customer: {}, address: {}, items: [], payment: {}, totals: {} });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        const parsed: StoredSession = JSON.parse(cached);
        setSessionId(parsed.sessionId || makeId('session'));
        setMessages(parsed.messages || []);
        setContext(parsed.context || { active_task: 'none' });
        setDraft(parsed.draft || { customer: {}, address: {}, items: [], payment: {}, totals: {} });
        return;
      }
    } catch {}
    setSessionId(makeId('session'));
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ sessionId, messages, context, draft }));
  }, [sessionId, messages, context, draft]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, loading]);

  const cartTotal = useMemo(() => (draft.items || []).reduce((sum: number, item: any) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0), [draft.items]);

  const addMessage = (message: Omit<AiDeskMessage, 'id' | 'timestamp'>) => {
    setMessages((current) => [...current, { ...message, id: makeId(), timestamp: new Date().toISOString() }]);
  };

  const reset = () => {
    const nextSession = makeId('session');
    setSessionId(nextSession);
    setMessages([]);
    setContext({ active_task: 'none' });
    setDraft({ customer: {}, address: {}, items: [], payment: {}, totals: {} });
    localStorage.removeItem(STORAGE_KEY);
  };

  const sendMessage = async (forcedText?: string) => {
    const text = forcedText || input;
    if (!text.trim() || loading) return;
    if (!forcedText) setInput('');
    addMessage({ role: 'user', text });
    setLoading(true);

    try {
      const response = await apiClient.post('/ai-chat/desk/message', {
        session_id: sessionId || makeId('session'),
        text,
        draft,
        context,
        history: messages.slice(-8).map((m) => ({ role: m.role, content: m.text, intent: m.intent })),
      });
      const data = response.data?.data || response.data;
      const blocks = data.blocks || [];
      const nextContext = { ...context, ...(data.context_patch || {}) };
      setContext(nextContext);
      if (data.social_commerce?.draft) setDraft(data.social_commerce.draft);
      addMessage({ role: 'assistant', text: data.assistant_response || response.data?.message || 'Action completed.', blocks, intent: data.intent });
    } catch (e: any) {
      addMessage({ role: 'assistant', text: e.response?.data?.message || 'ChatBasedERP backend request failed.', blocks: [{ type: 'error_card', text: e.response?.data?.message || 'ChatBasedERP backend request failed.' }] });
    } finally {
      setLoading(false);
    }
  };

  const addProductToDraft = (product: any) => {
    const item = {
      id: product.product_id || product.id,
      product_id: product.product_id || product.id,
      name: product.name,
      sku: product.sku || '',
      price: Number(product.price || 0),
      quantity: 1,
      discount_type: 'flat',
      discount_amount: 0,
      image: product.image || null,
      available_stock: product.available_stock ?? product.stock_quantity ?? null,
    };
    setDraft((current: any) => {
      const existing = (current.items || []).findIndex((row: any) => Number(row.product_id || row.id) === Number(item.product_id));
      const items = [...(current.items || [])];
      if (existing >= 0) items[existing] = { ...items[existing], quantity: Number(items[existing].quantity || 1) + 1 };
      else items.push(item);
      return { ...current, items };
    });
    addMessage({ role: 'system', text: `${product.name} added to the active draft.` });
  };

  const onConfirmed = (order: any) => {
    addMessage({ role: 'system', text: `Order ${order?.order_number || order?.id || ''} confirmed. Starting the next prompt as a fresh task.` });
    setContext({ active_task: 'none' });
    setDraft({ customer: {}, address: {}, items: [], payment: {}, totals: {} });
  };

  const examples = [
    { icon: PackageSearch, text: 'search jordan 3 retro high altstar size 42' },
    { icon: Boxes, text: 'is black jamdani saree available?' },
    { icon: ShoppingCart, text: 'Abdur Rahman 01819431051 Uttara sector 11 wants 1 Jamdani MJ1-1, 1000 bkash trx 123, 1000 bank, baki COD' },
    { icon: HelpCircle, text: 'show all orders of today' },
  ];

  return (
    <div className="grid h-full min-h-0 gap-3 lg:grid-cols-[1fr_320px]">
      <section className="flex min-h-0 flex-col overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-2xl shadow-slate-200/70">
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-950 text-white"><BrainCircuit className="h-5 w-5" /></div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-400">Central AI desk</p>
              <h2 className="text-base font-black tracking-tight text-slate-950">ChatBasedERP command surface</h2>
            </div>
          </div>
          <button onClick={reset} className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-black text-slate-600 hover:bg-white"><RefreshCw className="h-4 w-4" /> New task</button>
        </header>

        <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-50/80 p-3">
          {messages.length === 0 && (
            <div className="mx-auto max-w-3xl py-8">
              <div className="rounded-[2rem] border border-slate-200 bg-white p-6 text-center shadow-sm">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-white"><Sparkles className="h-6 w-6" /></div>
                <h3 className="mt-4 text-2xl font-black tracking-tight text-slate-950">Search products, make orders, check orders.</h3>
                <p className="mx-auto mt-2 max-w-xl text-sm font-semibold leading-6 text-slate-500">This is not a generic chatbot. It returns ERP blocks: product tables, order dropdowns, invoice cards, payment splits, and editable task state.</p>
              </div>
              <div className="mt-4 grid gap-2 md:grid-cols-2">
                {examples.map((example) => {
                  const Icon = example.icon;
                  return <button key={example.text} onClick={() => sendMessage(example.text)} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left text-sm font-bold text-slate-600 shadow-sm hover:border-blue-200 hover:bg-blue-50"><Icon className="mt-0.5 h-4 w-4 text-blue-600" /> {example.text}</button>;
                })}
              </div>
            </div>
          )}

          {messages.map((message) => (
            <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[92%] space-y-2 ${message.role === 'user' ? 'items-end' : 'items-start'}`}>
                {message.role === 'user' ? (
                  <div className="rounded-2xl rounded-br-md bg-slate-950 px-3 py-2 text-sm font-semibold leading-6 text-white shadow-sm">{message.text}</div>
                ) : message.role === 'system' ? (
                  <div className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400 shadow-sm">{message.text}</div>
                ) : (
                  <div className="space-y-2">
                    {(message.blocks?.length ? message.blocks : [{ type: 'assistant_text', text: message.text }]).map((block: any, index: number) => <AiDeskBlockRenderer key={index} block={block} sessionId={sessionId} onAddProduct={addProductToDraft} onConfirmed={onConfirmed} />)}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && <div className="flex items-center gap-2"><div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-sm"><Loader2 className="h-4 w-4 animate-spin" /></div><div className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-black uppercase tracking-wider text-blue-700">Hydrating ERP blocks</div></div>}
        </div>

        <footer className="border-t border-slate-200 bg-white p-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-1 shadow-sm focus-within:border-blue-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-50">
            <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} rows={1} placeholder="Type product search, order lookup, customer chat, payment split, or inventory question..." className="max-h-36 min-h-[2.4rem] w-full resize-none bg-transparent px-3 py-2 text-sm font-semibold leading-6 outline-none placeholder:text-slate-400" />
            <div className="flex justify-between border-t border-slate-200 px-2 py-1">
              <span className="text-[11px] font-bold text-slate-400">Enter sends · Shift+Enter new line</span>
              <button disabled={!input.trim() || loading} onClick={() => sendMessage()} className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950 px-3 py-1.5 text-[11px] font-black text-white disabled:bg-slate-200 disabled:text-slate-400"><Send className="h-3.5 w-3.5" /> Send</button>
            </div>
          </div>
        </footer>
      </section>

      <aside className="hidden min-h-0 overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-2xl shadow-slate-200/70 lg:flex lg:flex-col">
        <div className="border-b border-slate-100 p-4">
          <p className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-400">Active state</p>
          <h3 className="mt-1 text-lg font-black text-slate-950">{context.active_task || 'none'}</h3>
        </div>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          <div className="rounded-2xl bg-slate-50 p-3">
            <p className="text-xs font-black uppercase tracking-wider text-slate-400">Draft cart</p>
            <p className="mt-1 text-2xl font-black text-slate-950">{draft.items?.length || 0} items</p>
            <p className="text-sm font-bold text-slate-500">{formatCurrency(cartTotal)}</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-3">
            <p className="text-xs font-black uppercase tracking-wider text-slate-400">Customer</p>
            <p className="mt-1 text-sm font-black text-slate-950">{draft.customer?.name || 'Not selected'}</p>
            <p className="text-xs font-bold text-slate-500">{draft.customer?.phone || 'No phone'}</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-3">
            <p className="text-xs font-black uppercase tracking-wider text-slate-400">Last product search</p>
            <p className="mt-1 text-sm font-bold text-slate-600">{context.last_product_searches?.[0]?.query || 'No product searched yet'}</p>
          </div>
        </div>
      </aside>
    </div>
  );
}

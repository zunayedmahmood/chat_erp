'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Clock, MessageSquare, ShieldCheck, ShoppingBag, Sparkles, TrendingUp } from 'lucide-react';
import AiSidebar from '../../components/ai-shell/AiSidebar';
import AiTopbar from '../../components/ai-shell/AiTopbar';
import { authHelper } from '../../lib/auth';

export default function DashboardPage() {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    if (!authHelper.isAuthenticated()) router.push('/login');
    else setIsAuthenticated(true);
  }, [router]);

  if (!isAuthenticated) return null;

  const metrics = [
    { label: 'Prototype scope', value: 'Social commerce', icon: MessageSquare },
    { label: 'Booking safety', value: 'Manual confirm', icon: ShieldCheck },
    { label: 'Session mode', value: 'Local draft', icon: Clock },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-950">
      <AiSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AiTopbar onMenuToggle={() => setSidebarOpen(!sidebarOpen)} title="Deshio AI Dashboard" />
        <main className="flex-1 overflow-y-auto bg-desktop-grid p-4 md:p-6">
          <section className="invoice-watermark overflow-hidden rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm md:p-8">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-black uppercase tracking-wider text-blue-700">
                <Sparkles className="h-3.5 w-3.5" /> AI order workspace
              </span>
              <h1 className="mt-5 text-3xl font-black tracking-tight text-slate-950 md:text-5xl">Build social-commerce orders from cart + chat.</h1>
              <p className="mt-4 max-w-2xl text-sm font-medium leading-7 text-slate-500 md:text-base">
                The prototype keeps ERP control in Laravel and presents operators with a clean invoice-first workspace. Nothing is booked until the operator confirms the preview.
              </p>
              <Link
                href="/ai-chat/social-commerce"
                className="mt-7 inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-black text-white shadow-xl shadow-slate-200 transition hover:bg-slate-800"
              >
                Open social-commerce AI desk <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>

          <section className="mt-5 grid gap-4 md:grid-cols-3">
            {metrics.map((metric) => {
              const Icon = metric.icon;
              return (
                <div key={metric.label} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-black uppercase tracking-wider text-slate-400">{metric.label}</p>
                  <p className="mt-1 text-xl font-black text-slate-950">{metric.value}</p>
                </div>
              );
            })}
          </section>

          <section className="mt-5 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-black tracking-tight text-slate-950">Operator flow</h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {[
                  ['1', 'Search and add products'],
                  ['2', 'Paste raw customer chat'],
                  ['3', 'Confirm invoice preview'],
                ].map(([step, label]) => (
                  <div key={step} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-950 text-xs font-black text-white">{step}</span>
                    <p className="mt-4 text-sm font-bold text-slate-700">{label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <ShoppingBag className="h-6 w-6 text-blue-600" />
              <h2 className="mt-4 text-lg font-black tracking-tight text-slate-950">Today-ready UI</h2>
              <p className="mt-2 text-sm font-medium leading-6 text-slate-500">
                Clean split panes, order dropdown cards, editable missing-field forms, and invoice cards designed for fast operator validation.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">
                <TrendingUp className="h-3.5 w-3.5" /> Built for expansion
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

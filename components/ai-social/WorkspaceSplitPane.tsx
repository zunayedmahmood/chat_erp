'use client';

import React, { useEffect, useState } from 'react';
import { CreditCard, MessageSquare, PackageSearch, ReceiptText, Truck, UserRound, ChevronLeft, ChevronRight } from 'lucide-react';
import ProductSearchPanel from './ProductSearchPanel';
import CartRail from './CartRail';
import PaymentMethodCardGrid from './PaymentMethodCardGrid';
import ChatTimeline from './ChatTimeline';
import { useAiSocialStore } from '../../stores/useAiSocialStore';

type LeftTab = 'catalog' | 'cart' | 'customer' | 'payment';

export default function WorkspaceSplitPane() {
  const { initSession, customerDraft, updateCustomer, addressDraft, updateAddress, cart, totals, missingFields } = useAiSocialStore();
  const [activeLeftTab, setActiveLeftTab] = useState<LeftTab>('catalog');
  const [mobileActivePane, setMobileActivePane] = useState<'draft' | 'chat'>('chat');
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    initSession();
  }, [initSession]);

  const tabs = [
    { key: 'catalog' as const, label: 'Catalog', icon: PackageSearch },
    { key: 'cart' as const, label: 'Cart', icon: ReceiptText, count: cart.length },
    { key: 'customer' as const, label: 'Customer', icon: UserRound, count: missingFields.length },
    { key: 'payment' as const, label: 'Payment', icon: CreditCard },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-2xl shadow-slate-200/70">
      <div className="flex border-b border-slate-200 bg-white lg:hidden">
        {[
          { key: 'chat' as const, label: 'AI chat', icon: MessageSquare },
          { key: 'draft' as const, label: 'Order desk', icon: ReceiptText },
        ].map((pane) => {
          const Icon = pane.icon;
          const active = mobileActivePane === pane.key;
          return (
            <button
              key={pane.key}
              onClick={() => setMobileActivePane(pane.key)}
              className={`flex flex-1 items-center justify-center gap-2 px-4 py-3 text-xs font-black uppercase tracking-wider ${
                active ? 'bg-slate-950 text-white' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" /> {pane.label}
            </button>
          );
        })}
      </div>

      <div className={`grid min-h-0 flex-1 transition-all duration-300 ${isCollapsed ? 'lg:grid-cols-[0px_1fr]' : 'lg:grid-cols-[minmax(440px,0.95fr)_minmax(460px,1.05fr)]'}`}>
        <section className={`${mobileActivePane === 'draft' ? 'flex' : 'hidden'} min-h-0 flex-col border-r border-slate-200 bg-slate-50/70 lg:flex overflow-hidden transition-all duration-300 ${isCollapsed ? 'lg:opacity-0 lg:w-0' : 'lg:opacity-100 lg:w-auto'}`}>
          <div className="border-b border-slate-200 bg-white p-3">
            <div className="flex gap-2 overflow-x-auto rounded-2xl bg-slate-100 p-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeLeftTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveLeftTab(tab.key)}
                    className={`flex min-w-max flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-black transition ${
                      active ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                    {typeof tab.count === 'number' && tab.count > 0 && (
                      <span className="rounded-full bg-slate-950 px-1.5 py-0.5 text-[9px] leading-none text-white">{tab.count}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-hidden p-3 md:p-4">
            {activeLeftTab === 'catalog' && <ProductSearchPanel />}
            {activeLeftTab === 'cart' && <CartRail />}
            {activeLeftTab === 'payment' && <PaymentMethodCardGrid />}
            {activeLeftTab === 'customer' && (
              <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 p-5">
                  <p className="text-xs font-black uppercase tracking-wider text-slate-400">Customer and delivery</p>
                  <h3 className="mt-1 text-xl font-black tracking-tight text-slate-950">Prefill the invoice identity</h3>
                </div>

                <div className="flex-1 space-y-5 overflow-y-auto p-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-slate-500">Full name</span>
                      <input value={customerDraft.name || ''} onChange={(e) => updateCustomer({ name: e.target.value })} placeholder="Customer name" className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold outline-none focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-50" />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-slate-500">Phone</span>
                      <input value={customerDraft.phone || ''} onChange={(e) => updateCustomer({ phone: e.target.value })} placeholder="017xxxxxxxx" className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold outline-none focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-50" />
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-slate-500">Email</span>
                      <input value={customerDraft.email || ''} onChange={(e) => updateCustomer({ email: e.target.value })} placeholder="Optional" className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold outline-none focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-50" />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-slate-500">Social ID</span>
                      <input value={customerDraft.social_id || ''} onChange={(e) => updateCustomer({ social_id: e.target.value })} placeholder="Messenger/Page ref" className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold outline-none focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-50" />
                    </label>
                  </div>

                  <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-black uppercase tracking-wider text-slate-400">Delivery address</p>
                        <h4 className="text-sm font-black text-slate-900">Bangladesh logistics fields</h4>
                      </div>
                      <Truck className="h-5 w-5 text-blue-600" />
                    </div>
                    <div className="space-y-4">
                      <textarea value={addressDraft.address_line_1 || ''} onChange={(e) => updateAddress({ address_line_1: e.target.value })} placeholder="House, road, area, landmark" rows={3} className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-semibold outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50" />
                      <div className="grid gap-3 sm:grid-cols-2">
                        <input value={addressDraft.city || ''} onChange={(e) => updateAddress({ city: e.target.value })} placeholder="City" className="rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-semibold outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50" />
                        <input value={addressDraft.district || ''} onChange={(e) => updateAddress({ district: e.target.value })} placeholder="District" className="rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-semibold outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50" />
                        <input value={addressDraft.division || ''} onChange={(e) => updateAddress({ division: e.target.value })} placeholder="Division" className="rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-semibold outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50" />
                        <input value={addressDraft.postal_code || ''} onChange={(e) => updateAddress({ postal_code: e.target.value })} placeholder="Postal code" className="rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-semibold outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-center justify-between text-sm font-bold text-slate-600">
                    <span>Current draft total</span>
                    <span>৳{totals.total.toLocaleString('en-US')}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className={`${mobileActivePane === 'chat' ? 'flex' : 'hidden'} relative min-h-0 flex-col bg-white lg:flex`}>
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="absolute left-0 top-6 z-20 hidden -translate-x-1/2 items-center justify-center rounded-full border border-slate-200 bg-white p-1.5 text-slate-500 shadow-md hover:bg-slate-50 hover:text-slate-800 lg:flex transition hover:scale-110"
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
          <ChatTimeline />
        </section>
      </div>
    </div>
  );
}

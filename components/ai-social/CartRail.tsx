'use client';

import React, { useEffect, useState } from 'react';
import { Minus, Plus, ReceiptText, ShoppingBag, Tag, Trash2, Truck } from 'lucide-react';
import { useAiSocialStore } from '../../stores/useAiSocialStore';
import { formatCurrency } from '../../lib/formatters';

export default function CartRail() {
  const { cart, totals, updateCartItemQty, updateCartItemDiscount, removeFromCart, updateShippingAndDiscount, addMessage } = useAiSocialStore();
  const [shippingInput, setShippingInput] = useState(totals.shipping);
  const [orderDiscountInput, setOrderDiscountInput] = useState(0);

  useEffect(() => {
    setShippingInput(totals.shipping);
  }, [totals.shipping]);

  const handleRemove = (id: number, name: string) => {
    removeFromCart(id);
    addMessage({ role: 'system', type: 'system_event', text: `Removed ${name} from the order draft.` });
  };

  const updateShipping = (value: number) => {
    setShippingInput(value);
    updateShippingAndDiscount(value, orderDiscountInput);
  };

  const updateDiscount = (value: number) => {
    setOrderDiscountInput(value);
    updateShippingAndDiscount(shippingInput, value);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-slate-400">Invoice draft</p>
            <h3 className="mt-1 text-xl font-black tracking-tight text-slate-950">Cart and pricing</h3>
            <p className="mt-1 text-sm font-medium text-slate-500">Discounts and delivery charges update the chat invoice instantly.</p>
          </div>
          <div className="rounded-2xl bg-slate-950 px-3 py-2 text-xs font-black text-white">{cart.length} items</div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {cart.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-100 text-slate-400">
              <ShoppingBag className="h-7 w-7" />
            </div>
            <p className="text-sm font-black text-slate-700">Cart is empty</p>
            <p className="mt-1 max-w-xs text-xs font-medium leading-5 text-slate-400">Add products from catalog or ask AI to parse items from a customer message.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {cart.map((item) => {
              const lineSubtotal = item.price * item.quantity;
              const discountValue = item.discount_type === 'percentage' ? lineSubtotal * ((item.discount_amount || 0) / 100) : (item.discount_amount || 0) * item.quantity;
              const lineTotal = Math.max(0, lineSubtotal - discountValue);

              return (
                <article key={item.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex gap-3">
                    <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white text-slate-300 shadow-sm">
                      {item.image ? <img src={item.image} alt={item.name} className="h-full w-full object-cover" /> : <ShoppingBag className="h-5 w-5" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h4 className="truncate text-sm font-black text-slate-950">{item.name}</h4>
                          <p className="mt-0.5 font-mono text-[11px] font-bold text-slate-400">{item.sku}</p>
                        </div>
                        <button onClick={() => handleRemove(item.id, item.name)} className="rounded-xl border border-rose-100 bg-white p-2 text-rose-500 hover:bg-rose-50">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-3 grid grid-cols-[0.9fr_1fr_auto] items-center gap-2">
                        <div className="flex items-center overflow-hidden rounded-2xl border border-slate-200 bg-white">
                          <button type="button" onClick={() => updateCartItemQty(item.id, item.quantity - 1)} className="px-2.5 py-2 text-slate-500 hover:bg-slate-50"><Minus className="h-3.5 w-3.5" /></button>
                          <span className="min-w-8 text-center text-sm font-black text-slate-950">{item.quantity}</span>
                          <button type="button" onClick={() => updateCartItemQty(item.id, item.quantity + 1)} className="px-2.5 py-2 text-slate-500 hover:bg-slate-50"><Plus className="h-3.5 w-3.5" /></button>
                        </div>

                        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-2 py-1.5">
                          <Tag className="h-3.5 w-3.5 text-slate-400" />
                          <input
                            type="number"
                            min="0"
                            value={item.discount_amount || ''}
                            onChange={(e) => updateCartItemDiscount(item.id, item.discount_type || 'flat', Math.max(0, Number(e.target.value) || 0))}
                            placeholder="0"
                            className="min-w-0 flex-1 bg-transparent text-right text-xs font-black outline-none"
                          />
                          <button onClick={() => updateCartItemDiscount(item.id, item.discount_type === 'flat' ? 'percentage' : 'flat', item.discount_amount || 0)} className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-black text-slate-600">
                            {item.discount_type === 'percentage' ? '%' : '৳'}
                          </button>
                        </div>

                        <div className="text-right">
                          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total</p>
                          <p className="text-sm font-black text-slate-950">{formatCurrency(lineTotal)}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <div className="border-t border-slate-100 bg-slate-50 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-slate-500"><Truck className="h-3 w-3" /> Shipping</span>
            <input type="number" min="0" value={shippingInput || ''} onChange={(e) => updateShipping(Math.max(0, Number(e.target.value) || 0))} placeholder="0" className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-black outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50" />
          </label>
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-slate-500"><Tag className="h-3 w-3" /> Order discount</span>
            <input type="number" min="0" value={orderDiscountInput || ''} onChange={(e) => updateDiscount(Math.max(0, Number(e.target.value) || 0))} placeholder="0" className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-black outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50" />
          </label>
        </div>

        <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-950">
            <ReceiptText className="h-4 w-4 text-blue-600" /> Invoice total
          </div>
          <div className="space-y-2 text-sm font-semibold text-slate-500">
            <div className="flex justify-between"><span>Subtotal</span><span className="text-slate-900">{formatCurrency(totals.subtotal)}</span></div>
            <div className="flex justify-between"><span>Discount</span><span className="text-emerald-700">-{formatCurrency(totals.discount)}</span></div>
            <div className="flex justify-between"><span>Shipping</span><span className="text-slate-900">{formatCurrency(totals.shipping)}</span></div>
            <div className="flex justify-between"><span>VAT</span><span className="text-slate-900">{formatCurrency(totals.vat)}</span></div>
            <div className="border-t border-slate-100 pt-3">
              <div className="flex items-end justify-between">
                <span className="text-slate-950">Grand total</span>
                <span className="text-2xl font-black text-slate-950">{formatCurrency(totals.total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

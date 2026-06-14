'use client';

import React from 'react';
import { AlertCircle, CheckCircle2, FileText, ShieldCheck } from 'lucide-react';
import { InvoicePreview } from '../../types/ai-social';
import { formatAddress, formatCurrency } from '../../lib/formatters';
import { useAiSocialStore } from '../../stores/useAiSocialStore';

interface InvoiceMessageCardProps {
  preview: InvoicePreview;
  onConfirmClick?: () => void;
  onValidateClick?: () => void;
  validationError?: string | null;
}

export default function InvoiceMessageCard({ preview, onConfirmClick, onValidateClick, validationError }: InvoiceMessageCardProps) {
  const {
    cart,
    customerDraft,
    addressDraft,
    paymentDraft,
    totals,
    updateCustomer,
    updateAddress,
    updatePayment,
    updateCartItemQty,
    updateCartItemDiscount,
    removeFromCart,
    updateShippingAndDiscount,
    validation,
    setCart,
  } = useAiSocialStore();

  const isCartEmpty = cart.length === 0;
  const hasErrors = Object.keys(validation.errors || {}).length > 0;

  const syncedRef = React.useRef(false);
  React.useEffect(() => {
    if (syncedRef.current) return;
    syncedRef.current = true;

    if (preview) {
      if (preview.items && preview.items.length > 0) {
        setCart(preview.items);
      }
      if (preview.customer) {
        updateCustomer(preview.customer);
      }
      if (preview.address) {
        updateAddress(preview.address);
      }
      if (preview.payment) {
        updatePayment(preview.payment);
      }
      if (preview.totals) {
        const itemDiscounts = (preview.items || []).reduce((acc: number, item: any) => {
          const lineSubtotal = item.price * item.quantity;
          const itemDiscount = item.discount_type === 'percentage' ? lineSubtotal * ((item.discount_amount || 0) / 100) : (item.discount_amount || 0) * item.quantity;
          return acc + itemDiscount;
        }, 0);
        const orderDiscount = Math.max(0, (preview.totals.discount || 0) - itemDiscounts);
        updateShippingAndDiscount(preview.totals.shipping || 0, orderDiscount);
      }
    }
  }, [preview]);

  return (
    <div className="w-full max-w-2xl overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-xl shadow-slate-200/70">
      <div className="invoice-watermark border-b border-slate-200 p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-white">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-slate-400">Interactive preview</p>
              <h3 className="text-lg font-black tracking-tight text-slate-950">Order invoice draft</h3>
            </div>
          </div>
          <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wider ${validation.is_valid ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
            {validation.is_valid ? 'Ready to confirm' : 'Needs review'}
          </span>
        </div>
      </div>

      <div className="space-y-4 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Customer</p>
            <input
              type="text"
              value={customerDraft.name || ''}
              onChange={(e) => updateCustomer({ name: e.target.value })}
              className="mt-2 w-full bg-transparent text-sm font-black text-slate-950 border-b border-dashed border-slate-200 hover:border-slate-400 focus:border-blue-500 outline-none"
              placeholder="Customer Name"
            />
            <input
              type="text"
              value={customerDraft.phone || ''}
              onChange={(e) => updateCustomer({ phone: e.target.value })}
              className="mt-1.5 w-full bg-transparent text-xs font-bold text-slate-500 border-b border-dashed border-slate-200 hover:border-slate-400 focus:border-blue-500 outline-none"
              placeholder="Phone Number"
            />
          </div>
          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Delivery</p>
            <textarea
              value={addressDraft.address_line_1 || ''}
              onChange={(e) => updateAddress({ address_line_1: e.target.value })}
              rows={2}
              className="mt-2 w-full bg-transparent text-xs font-semibold leading-5 text-slate-600 border-b border-dashed border-slate-200 hover:border-slate-400 focus:border-blue-500 outline-none resize-none"
              placeholder="Delivery Address"
            />
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-4">
          <p className="mb-3 text-[10px] font-black uppercase tracking-wider text-slate-400">Items</p>
          <div className="max-h-52 space-y-2 overflow-y-auto">
            {cart.map((item, index) => {
              const lineSubtotal = item.price * item.quantity;
              const itemDiscount = item.discount_type === 'percentage' ? lineSubtotal * ((item.discount_amount || 0) / 100) : (item.discount_amount || 0) * item.quantity;
              const lineTotal = Math.max(0, lineSubtotal - itemDiscount);
              return (
                <div key={`${item.id}-${index}`} className="flex flex-col gap-2 rounded-2xl bg-slate-50 px-3 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-black text-slate-900">{item.name}</p>
                      <p className="text-[11px] font-bold text-slate-400">
                        {formatCurrency(item.price)} each • SKU: {item.sku || '—'}
                      </p>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="rounded-lg border border-rose-100 bg-white px-2 py-1 text-[10px] font-black text-rose-500 hover:bg-rose-50"
                    >
                      Remove
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between gap-4 mt-1">
                    {/* Quantity controls */}
                    <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-white">
                      <button type="button" onClick={() => updateCartItemQty(item.id, item.quantity - 1)} className="px-2 py-0.5 text-slate-500 hover:bg-slate-50 text-xs font-bold">−</button>
                      <span className="min-w-6 text-center text-xs font-black text-slate-950">{item.quantity}</span>
                      <button type="button" onClick={() => updateCartItemQty(item.id, item.quantity + 1)} className="px-2 py-0.5 text-slate-500 hover:bg-slate-50 text-xs font-bold">+</button>
                    </div>

                    {/* Discount controls */}
                    <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-0.5 flex-1 max-w-[150px]">
                      <span className="text-[9px] text-slate-400 font-black uppercase">Disc:</span>
                      <input
                        type="number"
                        min="0"
                        value={item.discount_amount || ''}
                        onChange={(e) => updateCartItemDiscount(item.id, item.discount_type || 'flat', Math.max(0, Number(e.target.value) || 0))}
                        placeholder="0"
                        className="min-w-0 w-10 bg-transparent text-right text-xs font-black outline-none"
                      />
                      <button
                        onClick={() => updateCartItemDiscount(item.id, item.discount_type === 'flat' ? 'percentage' : 'flat', item.discount_amount || 0)}
                        className="rounded bg-slate-100 px-1 py-0.5 text-[9px] font-black text-slate-600"
                      >
                        {item.discount_type === 'percentage' ? '%' : '৳'}
                      </button>
                    </div>

                    <p className="flex-shrink-0 text-sm font-black text-slate-950">{formatCurrency(lineTotal)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl bg-slate-950 p-5 text-white shadow-xl shadow-slate-200">
          <TotalRow label="Subtotal" value={formatCurrency(totals.subtotal)} />
          
          <div className="flex items-center justify-between py-1.5 text-sm font-bold text-slate-300">
            <span>Order Discount</span>
            <div className="flex items-center gap-1 rounded-xl border border-white/20 bg-white/5 px-2 py-0.5">
              <input
                type="number"
                min="0"
                value={Math.max(0, totals.discount - cart.reduce((acc, item) => acc + (item.discount_type === 'percentage' ? (item.price * item.quantity * (item.discount_amount || 0) / 100) : (item.discount_amount || 0) * item.quantity), 0)) || ''}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  updateShippingAndDiscount(totals.shipping, val);
                }}
                className="w-14 bg-transparent text-right text-xs font-black text-white outline-none"
                placeholder="0"
              />
              <span className="text-xs">৳</span>
            </div>
          </div>

          <div className="flex items-center justify-between py-1.5 text-sm font-bold text-slate-300">
            <span>Shipping</span>
            <div className="flex items-center gap-1 rounded-xl border border-white/20 bg-white/5 px-2 py-0.5">
              <input
                type="number"
                min="0"
                value={totals.shipping || ''}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  const itemDiscounts = cart.reduce((acc, item) => acc + (item.discount_type === 'percentage' ? (item.price * item.quantity * (item.discount_amount || 0) / 100) : (item.discount_amount || 0) * item.quantity), 0);
                  updateShippingAndDiscount(val, Math.max(0, totals.discount - itemDiscounts));
                }}
                className="w-14 bg-transparent text-right text-xs font-black text-white outline-none"
                placeholder="0"
              />
              <span className="text-xs">৳</span>
            </div>
          </div>

          <TotalRow label="VAT" value={formatCurrency(totals.vat)} />
          
          <div className="mt-3 border-t border-white/10 pt-3">
            <div className="flex items-end justify-between">
              <span className="text-sm font-bold text-slate-300">Grand total</span>
              <span className="text-2xl font-black text-white">{formatCurrency(totals.total)}</span>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between py-1 text-sm font-bold text-slate-300">
            <span>Advance paid</span>
            <div className="flex items-center gap-1 rounded-xl border border-white/20 bg-white/5 px-2 py-0.5">
              <input
                type="number"
                min="0"
                value={paymentDraft.advance_amount || ''}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  updatePayment({ advance_amount: val, option: val > 0 ? 'partial' : 'cod' });
                }}
                className="w-14 bg-transparent text-right text-xs font-black text-white outline-none"
                placeholder="0"
              />
              <span className="text-xs">৳</span>
            </div>
          </div>
        </div>

        {hasErrors && (
          <div className="rounded-2xl border border-rose-100 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
            <div className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-wider">
              <AlertCircle className="h-4 w-4" /> Validation errors
            </div>
            <ul className="space-y-1">
              {Object.entries(validation.errors || {}).map(([field, errors]) => (
                <li key={field}><strong>{field}:</strong> {Array.isArray(errors) ? errors.join(', ') : String(errors)}</li>
              ))}
            </ul>
          </div>
        )}

        {validationError && <div className="rounded-2xl border border-rose-100 bg-rose-50 p-4 text-sm font-bold text-rose-700">{validationError}</div>}

        <div className="grid gap-3 sm:grid-cols-2">
          <button onClick={onValidateClick} disabled={isCartEmpty} className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-black text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50">
            <ShieldCheck className="h-4 w-4" /> Validate draft
          </button>
          <button onClick={onConfirmClick} disabled={!validation.is_valid || isCartEmpty} className="flex items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 py-3 text-sm font-black text-white shadow-lg shadow-slate-200 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400">
            <CheckCircle2 className="h-4 w-4" /> Confirm order
          </button>
        </div>
      </div>
    </div>
  );
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1.5 text-sm font-bold text-slate-300">
      <span>{label}</span>
      <span className="text-white">{value}</span>
    </div>
  );
}

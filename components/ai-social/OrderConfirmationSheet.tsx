'use client';

import React, { useState } from 'react';
import { Check, CheckCircle2, FileText, Loader2, ShieldCheck, Store, X } from 'lucide-react';
import apiClient from '../../lib/apiClient';
import { formatAddress, formatCurrency } from '../../lib/formatters';
import { useAiSocialStore } from '../../stores/useAiSocialStore';

interface OrderConfirmationSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function OrderConfirmationSheet({ isOpen, onClose }: OrderConfirmationSheetProps) {
  const {
    cart,
    customerDraft,
    addressDraft,
    paymentDraft,
    totals,
    sessionId,
    addMessage,
    setConfirmToken,
    setValidation,
    setMissingFields,
    setLastPreview,
    setCreatedOrder,
    resetOrderSession,
  } = useAiSocialStore();
  const [loading, setLoading] = useState(false);
  const [successOrder, setSuccessOrder] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const cleanEmail = (email?: string | null, phone?: string | null) => {
    const value = email ? String(email).trim() : '';
    const cleanPhone = phone ? String(phone).replace(/\D/g, '') : '';
    if (!value) return null;
    if (value.toLowerCase().endsWith('@deshio.com') || value.toLowerCase().endsWith('@guest.local') || value.toLowerCase() === `${cleanPhone}@deshio.com`) return null;
    return value;
  };

  const normalizeDraftForConfirm = (draft: any) => ({
    ...draft,
    customer: { ...(draft.customer || {}), email: cleanEmail(draft.customer?.email, draft.customer?.phone) },
    items: (draft.items || []).map((item: any) => ({
      ...item,
      id: item.id === undefined || item.id === null ? undefined : String(item.id),
    })),
  });

  const buildDraftPayload = () => ({
    customer: {
      name: customerDraft.name,
      phone: customerDraft.phone,
      email: cleanEmail(customerDraft.email, customerDraft.phone),
      social_id: customerDraft.social_id || null,
    },
    address: {
      address_line_1: addressDraft.address_line_1,
      city: addressDraft.city,
      district: addressDraft.district,
      division: addressDraft.division,
      postal_code: addressDraft.postal_code || '1000',
      pathao_city_id: addressDraft.pathao_city_id,
      pathao_zone_id: addressDraft.pathao_zone_id,
      pathao_area_id: addressDraft.pathao_area_id,
      is_international: addressDraft.is_international || false,
    },
    items: cart.map((item) => ({
      id: item.id === undefined || item.id === null ? undefined : String(item.id),
      item_type: (item as any).item_type || ((item as any).service_id ? 'service' : 'product'),
      product_id: item.product_id || item.id || null,
      service_id: (item as any).service_id || null,
      variant_id: item.variant_id || null,
      name: item.name || '',
      sku: item.sku || '',
      price: item.price || 0,
      quantity: item.quantity || 1,
      discount_type: item.discount_type || 'flat',
      discount_amount: item.discount_amount || 0,
      total_discount: item.total_discount || 0,
    })),
    payment: {
      option: paymentDraft.option || 'cod',
      method_id: paymentDraft.method_id || 1,
      method_name: paymentDraft.method_name,
      amount: paymentDraft.amount,
      advance_amount: paymentDraft.advance_amount || 0,
      transaction_reference: paymentDraft.transaction_reference || '',
      notes: paymentDraft.notes || '',
    },
    totals: {
      subtotal: totals.subtotal,
      discount: totals.discount,
      shipping: totals.shipping,
      vat: totals.vat,
      total: totals.total,
      due_amount: totals.due_amount,
    },
  });

  const handleConfirmSubmit = async () => {
    setLoading(true);
    setErrorMsg(null);

    try {
      const draftPayload = buildDraftPayload();
      const previewResponse = await apiClient.post('/ai-chat/social-commerce/preview', {
        session_id: sessionId,
        draft: draftPayload,
      });
      const previewData = previewResponse.data?.data || previewResponse.data;
      const previewDraft = normalizeDraftForConfirm(previewData.draft || draftPayload);
      const previewValidation = previewData.validation || { is_valid: false, errors: {}, warnings: [], stock_validated: false };
      const freshConfirmToken = previewData.confirm_token || '';

      setConfirmToken(freshConfirmToken);
      setValidation({
        is_valid: !!previewValidation.is_valid,
        errors: previewValidation.errors || {},
        warnings: previewValidation.warnings || {},
        stock_validated: !!previewValidation.stock_validated,
      });
      setMissingFields(previewValidation.missing_fields || []);
      setLastPreview({
        items: previewDraft.items || [],
        customer: previewDraft.customer || {},
        address: previewDraft.address || {},
        payment: previewDraft.payment || {},
        totals: previewDraft.totals || totals,
      });

      if (!previewValidation.is_valid) {
        const firstError = Object.values(previewValidation.errors || {})
          .flat()
          .filter(Boolean)[0] as string | undefined;
        throw new Error(firstError || 'Please complete the missing order details before confirming.');
      }

      const response = await apiClient.post('/ai-chat/social-commerce/confirm', {
        session_id: sessionId,
        confirm_token: freshConfirmToken,
        draft: normalizeDraftForConfirm(previewDraft),
      });

      const data = response.data?.data?.order || response.data?.order || response.data?.data || response.data;
      setSuccessOrder(data);
      setCreatedOrder(data);
      addMessage({ role: 'system', type: 'system_event', text: `Confirmed order #${data.order_number || data.id} in ERP.`, data: { order: data } });
      addMessage({ role: 'assistant', type: 'assistant_text', text: `Order created successfully: #${data.order_number || data.id}. You can now print the invoice from the confirmation modal.`, data: { order: data } });
    } catch (e: any) {
      setErrorMsg(e.response?.data?.message || e.response?.data?.error || e.message || 'Order booking was rejected by the Laravel gateway.');
    } finally {
      setLoading(false);
    }
  };

  const handleFreshStart = () => {
    resetOrderSession();
    setSuccessOrder(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-2xl shadow-slate-950/20">
        <div className="flex items-center justify-between border-b border-slate-200 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-slate-400">Final validation</p>
              <h3 className="text-lg font-black tracking-tight text-slate-950">Confirm ERP booking</h3>
            </div>
          </div>
          <button disabled={loading} onClick={onClose} className="rounded-2xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-50">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {successOrder ? (
            <div className="py-8 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                <Check className="h-8 w-8" />
              </div>
              <h4 className="mt-5 text-2xl font-black tracking-tight text-slate-950">Order created successfully</h4>
              <p className="mt-2 text-sm font-medium text-slate-500">The order was booked inside the Deshio ERP database.</p>

              <div className="mx-auto mt-6 max-w-md rounded-3xl border border-slate-200 bg-slate-50 p-4 text-left">
                <InfoRow label="Order number" value={`#${successOrder.order_number || successOrder.id}`} />
                <InfoRow label="Customer" value={`${successOrder.customer?.name || customerDraft.name || 'Customer'} · ${successOrder.customer?.phone || customerDraft.phone || ''}`} />
                <InfoRow label="Invoice amount" value={formatCurrency(successOrder.total_amount || successOrder.total)} />
                <InfoRow label="Payment" value={`${successOrder.payment_status || 'pending'} · Due ${formatCurrency(successOrder.outstanding_amount || 0)}`} />
                <InfoRow label="Fulfillment store" value={successOrder.store?.name || `Store #${successOrder.store_id || 'Global'}`} icon={<Store className="h-3.5 w-3.5" />} />
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <a href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api'}/ai-chat/invoice/${successOrder.id}/pdf`} target="_blank" rel="noopener noreferrer" className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-black text-slate-700 hover:bg-slate-50">
                  <FileText className="h-4 w-4" /> Print invoice
                </a>
                <button onClick={handleFreshStart} className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 py-3 text-sm font-black text-white hover:bg-slate-800">
                  <CheckCircle2 className="h-4 w-4" /> New customer session
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <section className="invoice-watermark rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-xs font-black uppercase tracking-wider text-slate-400">Operator checklist</p>
                <div className="mt-4 grid gap-3">
                  <ChecklistLine label="Customer" value={`${customerDraft.name || 'Missing'} (${customerDraft.phone || 'No phone'})`} />
                  <ChecklistLine label="Address" value={formatAddress(addressDraft)} />
                  <ChecklistLine label="Payment" value={`${paymentDraft.option || 'COD'} via ${paymentDraft.method_name || 'Cash'}`} />
                </div>
              </section>

              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-black uppercase tracking-wider text-slate-400">Items summary</p>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-black text-slate-600">{cart.length} lines</span>
                </div>
                <div className="mt-3 max-h-44 space-y-2 overflow-y-auto">
                  {cart.map((item, index) => (
                    <div key={`${item.id}-${index}`} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-black text-slate-900">{item.name}</p>
                        <p className="text-[11px] font-bold text-slate-400">Qty {item.quantity} × {formatCurrency(item.price)}</p>
                      </div>
                      <p className="flex-shrink-0 text-sm font-black text-slate-950">{formatCurrency(item.price * item.quantity)}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-3xl bg-slate-950 p-5 text-white shadow-xl shadow-slate-200">
                <TotalLine label="Subtotal" value={formatCurrency(totals.subtotal)} />
                <TotalLine label="Discount" value={`-${formatCurrency(totals.discount)}`} />
                <TotalLine label="Shipping" value={formatCurrency(totals.shipping)} />
                <TotalLine label="VAT" value={formatCurrency(totals.vat)} />
                <div className="mt-3 border-t border-white/10 pt-3">
                  <div className="flex items-end justify-between">
                    <span className="text-sm font-bold text-slate-300">Total to book</span>
                    <span className="text-3xl font-black text-white">{formatCurrency(totals.total)}</span>
                  </div>
                </div>
              </section>

              {errorMsg && <div className="rounded-2xl border border-rose-100 bg-rose-50 p-4 text-sm font-bold text-rose-700">{errorMsg}</div>}
            </div>
          )}
        </div>

        {!successOrder && (
          <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 p-5 sm:flex-row">
            <button type="button" disabled={loading} onClick={onClose} className="flex-1 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-black text-slate-700 hover:bg-slate-50 disabled:opacity-60">
              Keep editing
            </button>
            <button type="button" disabled={loading} onClick={handleConfirmSubmit} className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 py-3 text-sm font-black text-white hover:bg-slate-800 disabled:opacity-60">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              {loading ? 'Booking order...' : 'Confirm and book order'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ChecklistLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-3 rounded-2xl bg-white p-3 shadow-sm">
      <div className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[10px] font-black text-emerald-700">✓</div>
      <div className="min-w-0">
        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{label}</p>
        <p className="truncate text-sm font-bold text-slate-800">{value}</p>
      </div>
    </div>
  );
}

function InfoRow({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-200 py-2 last:border-b-0">
      <span className="text-sm font-bold text-slate-500">{label}</span>
      <span className="inline-flex items-center gap-1.5 text-sm font-black text-slate-950">{icon}{value}</span>
    </div>
  );
}

function TotalLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1.5 text-sm font-bold text-slate-300">
      <span>{label}</span>
      <span className="text-white">{value}</span>
    </div>
  );
}

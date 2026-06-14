'use client';

import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, ClipboardPen } from 'lucide-react';
import { MissingField } from '../../types/ai-social';
import { useAiSocialStore } from '../../stores/useAiSocialStore';

interface MissingFieldFormCardProps {
  missingFields: MissingField[];
  onApplyChanges?: () => void;
}

export default function MissingFieldFormCard({ missingFields, onApplyChanges }: MissingFieldFormCardProps) {
  const { updateCustomer, updateAddress, updatePayment } = useAiSocialStore();
  const [values, setValues] = useState<Record<string, any>>(
    Object.fromEntries((missingFields || []).map((field) => [field.field_key, field.current_value || '']))
  );

  const handleChange = (fieldKey: string, value: string) => {
    setValues((previous) => ({ ...previous, [fieldKey]: value }));
  };

  const handleApply = () => {
    const customer: Record<string, any> = {};
    const address: Record<string, any> = {};
    const payment: Record<string, any> = {};

    Object.entries(values).forEach(([key, value]) => {
      if (key.startsWith('customer.')) customer[key.replace('customer.', '')] = value;
      if (key.startsWith('address.')) address[key.replace('address.', '')] = value;
      if (key.startsWith('payment.')) payment[key.replace('payment.', '')] = key.includes('amount') ? Number(value || 0) : value;
    });

    if (Object.keys(customer).length) updateCustomer(customer);
    if (Object.keys(address).length) updateAddress(address);
    if (Object.keys(payment).length) updatePayment(payment);
    onApplyChanges?.();
  };

  return (
    <div className="w-full max-w-2xl overflow-hidden rounded-[1.75rem] border border-amber-200 bg-white shadow-xl shadow-slate-200/70">
      <div className="border-b border-amber-100 bg-amber-50 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-amber-700 shadow-sm">
            <ClipboardPen className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-amber-700">Missing information</p>
            <h3 className="text-lg font-black tracking-tight text-slate-950">Complete these fields</h3>
          </div>
        </div>
      </div>

      <div className="space-y-4 p-5">
        <div className="flex gap-3 rounded-2xl border border-amber-100 bg-amber-50 p-4 text-sm font-semibold leading-6 text-amber-800">
          <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
          <span>The order is not ready yet. Fill the required fields below or type another message in chat.</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {(missingFields || []).map((field) => (
            <label key={field.field_key} className="block rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <span className="mb-1 block text-[10px] font-black uppercase tracking-wider text-slate-500">{field.label}</span>
              <input
                value={values[field.field_key] || ''}
                onChange={(e) => handleChange(field.field_key, e.target.value)}
                placeholder={field.description || field.label}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50"
              />
            </label>
          ))}
        </div>

        <button onClick={handleApply} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 py-3 text-sm font-black text-white shadow-lg shadow-slate-200 hover:bg-slate-800">
          <CheckCircle2 className="h-4 w-4" /> Apply and revalidate
        </button>
      </div>
    </div>
  );
}

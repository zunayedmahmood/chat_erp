'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Bot, Loader2, RefreshCw, Send, Sparkles, Wand2 } from 'lucide-react';
import apiClient from '../../lib/apiClient';
import { useAiSocialStore } from '../../stores/useAiSocialStore';
import InvoiceMessageCard from './InvoiceMessageCard';
import MissingFieldFormCard from './MissingFieldFormCard';
import OrderConfirmationSheet from './OrderConfirmationSheet';
import OrderDropdownResultList from './OrderDropdownResultList';

export default function ChatTimeline() {
  const {
    messages,
    isThinking,
    thinkingStage,
    sessionId,
    cart,
    customerDraft,
    addressDraft,
    paymentDraft,
    totals,
    addMessage,
    clearMessages,
    setThinking,
    setCart,
    updateCustomer,
    updateAddress,
    updatePayment,
    setMissingFields,
    setValidation,
    setCompressedContext,
  } = useAiSocialStore();

  const [input, setInput] = useState('');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isThinking]);

  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = 'auto';
    textareaRef.current.style.height = `${Math.min(150, textareaRef.current.scrollHeight)}px`;
  }, [input]);

  const isQueryIntent = (intent?: string | null) => Boolean(intent && intent.toLowerCase().includes('query'));

  const cleanCustomerForPayload = (customer: any) => {
    const email = customer?.email ? String(customer.email).trim() : '';
    const phone = customer?.phone ? String(customer.phone).replace(/\D/g, '') : '';
    const syntheticEmail = email && (email.toLowerCase().endsWith('@deshio.com') || email.toLowerCase().endsWith('@guest.local') || email.toLowerCase() === `${phone}@deshio.com`);
    return { ...customer, email: syntheticEmail ? null : (email || null) };
  };

  const draftPayload = (items = cart, customer = customerDraft, address = addressDraft, payment = paymentDraft) => ({
    customer: cleanCustomerForPayload(customer),
    address,
    items: items.map((item: any) => ({
      product_id: item.product_id || item.id,
      variant_id: item.variant_id || null,
      name: item.name || '',
      sku: item.sku || '',
      price: item.price || 0,
      quantity: item.quantity || 1,
      discount_type: item.discount_type || 'flat',
      discount_amount: item.discount_amount || 0,
    })),
    payment,
    totals,
  });

  const mapBackendItems = (items: any[]) => items.map((item: any) => ({
    id: item.product_id || item.id || Math.floor(Math.random() * 1000000),
    product_id: item.product_id || item.id,
    variant_id: item.variant_id || undefined,
    name: item.name || 'Unnamed item',
    sku: item.sku || '',
    price: Number(item.price || 0),
    quantity: Number(item.quantity || 1),
    discount_type: item.discount_type || 'flat',
    discount_amount: Number(item.discount_amount || 0),
    available_stock: item.available_stock,
    image: item.image || null,
  }));

  const handleManualValidation = async () => {
    setThinking(true, 'validate');
    setValidationError(null);

    try {
      const response = await apiClient.post('/ai-chat/social-commerce/preview', {
        session_id: sessionId,
        draft: draftPayload(),
      });
      const data = response.data?.data || response.data;
      const validation = data.validation || { is_valid: false, errors: {}, warnings: {}, stock_validated: false };
      const confirmToken = data.confirm_token || null;

      if (data.draft?.items) setCart(mapBackendItems(data.draft.items));
      useAiSocialStore.getState().setConfirmToken(confirmToken);
      setValidation({
        is_valid: Boolean(validation.is_valid),
        errors: validation.errors || {},
        warnings: validation.warnings || {},
        stock_validated: Boolean(validation.stock_validated),
      });
      setMissingFields(validation.missing_fields || []);

      addMessage({ role: 'system', type: 'system_event', text: 'Draft revalidated against ERP rules.' });
      if ((validation.missing_fields || []).length > 0) {
        addMessage({ role: 'assistant', type: 'missing_fields_form', text: 'Missing fields need attention before confirmation.', data: { fields: validation.missing_fields || [] } });
      }
    } catch (e: any) {
      setValidationError(e.response?.data?.message || 'Validation failed. Please check the Laravel backend response.');
    } finally {
      setThinking(false);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const rawText = textToSend ?? input;
    if (!rawText.trim() || isThinking) return;

    if (!textToSend) setInput('');
    setValidationError(null);
    addMessage({ role: 'user', type: 'user_text', text: rawText });
    setThinking(true, 'parse');

    try {
      const parseResponse = await apiClient.post('/ai-chat/social-commerce/parse', {
        session_id: sessionId,
        text: rawText,
        draft: draftPayload(),
        history: messages.map((message) => ({ role: message.role, content: message.text })),
      });

      const parseData = parseResponse.data?.data || parseResponse.data;
      const intent = parseData.intent || '';
      const parsedDraft = parseData.draft || {};
      const parsedCart = parsedDraft.items || [];
      const parsedCustomer = parsedDraft.customer || {};
      const parsedAddress = parsedDraft.address || {};
      const parsedPayment = parsedDraft.payment || {};
      const assistantText = parseData.assistant_response || "I parsed the message and prepared the current draft.";

      if (parseData.compressed_context) setCompressedContext(parseData.compressed_context);

      if (isQueryIntent(intent)) {
        let orders = parseData.query_result?.orders || parseData.order_query?.orders || [];
        if (!orders.length) {
          const filters = parseData.order_query || (intent === 'query_today_orders' ? { date: 'today' } : {});
          const queryString = new URLSearchParams(
            Object.entries(filters).reduce<Record<string, string>>((acc, [key, value]) => {
              if (value !== undefined && value !== null && value !== '') acc[key] = String(value);
              return acc;
            }, {})
          ).toString();
          const orderResponse = await apiClient.get(`/ai-chat/social-commerce/orders${queryString ? `?${queryString}` : ''}`);
          orders = orderResponse.data?.data?.orders || [];
        }
        addMessage({ role: 'assistant', type: 'assistant_text', text: assistantText });
        addMessage({ role: 'assistant', type: 'order_dropdown', text: 'Matching social-commerce orders loaded.', data: { orders } });
        return;
      }

      if (parsedCart.length > 0) setCart(mapBackendItems(parsedCart));
      if (Object.keys(parsedCustomer).length > 0) updateCustomer(parsedCustomer);
      if (Object.keys(parsedAddress).length > 0) updateAddress(parsedAddress);
      if (Object.keys(parsedPayment).length > 0) updatePayment(parsedPayment);

      setThinking(true, 'preview');
      const previewItems = parsedCart.length > 0 ? mapBackendItems(parsedCart) : cart;
      const previewCustomer = { ...customerDraft, ...parsedCustomer };
      const previewAddress = { ...addressDraft, ...parsedAddress };
      const previewPayment = { ...paymentDraft, ...parsedPayment };

      const previewResponse = await apiClient.post('/ai-chat/social-commerce/preview', {
        session_id: sessionId,
        draft: draftPayload(previewItems, previewCustomer, previewAddress, previewPayment),
      });

      const previewData = previewResponse.data?.data || previewResponse.data;
      const validation = previewData.validation || { is_valid: false, errors: {}, warnings: {}, stock_validated: false };
      const previewTotals = previewData.draft?.totals || totals;
      useAiSocialStore.getState().setConfirmToken(previewData.confirm_token || null);
      setValidation({
        is_valid: Boolean(validation.is_valid),
        errors: validation.errors || {},
        warnings: validation.warnings || {},
        stock_validated: Boolean(validation.stock_validated),
      });
      setMissingFields(validation.missing_fields || []);

      addMessage({ role: 'assistant', type: 'assistant_text', text: assistantText });
      if (previewItems.length > 0) {
        addMessage({
          role: 'assistant',
          type: 'invoice_preview',
          text: 'Invoice draft generated.',
          data: { items: previewItems, customer: previewCustomer, address: previewAddress, payment: previewPayment, totals: previewTotals },
        });
      }
      if ((validation.missing_fields || []).length > 0) {
        addMessage({ role: 'assistant', type: 'missing_fields_form', text: 'Please complete these fields.', data: { fields: validation.missing_fields || [] } });
      }
    } catch (e: any) {
      addMessage({ role: 'assistant', type: 'error_card', text: e.response?.data?.message || e.response?.data?.error || 'AI gateway communication failed.' });
    } finally {
      setThinking(false);
    }
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const suggestions = [
    'Customer is Rafi, 01712345678, Dhaka Mirpur 10. Wants 2 black panjabi. COD.',
    'Set payment to bKash, advance 500, trx TXN12345.',
    'Show all orders of today.',
    'Please validate the current cart and show the invoice preview.',
  ];

  const stageText = thinkingStage === 'parse' ? 'Parsing message' : thinkingStage === 'validate' ? 'Checking ERP rules' : thinkingStage === 'preview' ? 'Building invoice preview' : 'Syncing draft';

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
        <div>
          <p className="text-xs font-black uppercase tracking-wider text-slate-400">AI chat layer</p>
          <h3 className="mt-1 text-base font-black tracking-tight text-slate-950">Order conversation</h3>
        </div>
        <button
          type="button"
          onClick={() => clearMessages(true)}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-black text-slate-600 shadow-sm hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" /> Refresh chat
        </button>
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-slate-50/70 p-2.5 md:p-3">
        {messages.length === 0 ? (
          <div className="mx-auto flex h-full max-w-2xl flex-col justify-center py-5">
            <div className="rounded-[2rem] border border-slate-200 bg-white p-4 text-center shadow-sm invoice-watermark">
              <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-xl shadow-slate-200">
                <Wand2 className="h-5 w-5" />
              </div>
              <h4 className="text-xl font-black tracking-tight text-slate-950">Paste the customer chat.</h4>
              <p className="mx-auto mt-2 max-w-md text-xs font-medium leading-5 text-slate-500">
                The backend AI gateway will extract customer, address, payment and item intent, then return a draft invoice for confirmation.
              </p>
            </div>

            <div className="mt-3 grid gap-2">
              {suggestions.map((suggestion) => (
                <button key={suggestion} onClick={() => handleSendMessage(suggestion)} className="rounded-2xl border border-slate-200 bg-white p-3 text-left text-xs font-semibold leading-5 text-slate-600 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-800">
                  “{suggestion}”
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message) => {
            const isUser = message.role === 'user';
            const isSystem = message.role === 'system';

            if (isSystem) {
              return (
                <div key={message.id} className="flex justify-center">
                  <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400 shadow-sm">{message.text}</span>
                </div>
              );
            }

            return (
              <div key={message.id} className={`flex gap-1.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
                {!isUser && <div className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-white"><Bot className="h-3.5 w-3.5" /></div>}
                <div className={`max-w-[90%] space-y-1 ${isUser ? 'items-end' : 'items-start'}`}>
                  {message.type === 'user_text' || message.type === 'assistant_text' ? (
                    <div className={`rounded-2xl px-3 py-1.5 text-sm font-semibold leading-5 shadow-sm ${isUser ? 'rounded-br-md bg-slate-950 text-white' : 'rounded-bl-md border border-slate-200 bg-white text-slate-700'}`}>
                      {message.text}
                    </div>
                  ) : message.type === 'invoice_preview' ? (
                    <InvoiceMessageCard preview={message.data} onConfirmClick={() => setIsConfirmOpen(true)} onValidateClick={handleManualValidation} validationError={validationError} />
                  ) : message.type === 'missing_fields_form' ? (
                    <MissingFieldFormCard missingFields={message.data.fields || []} onApplyChanges={handleManualValidation} />
                  ) : message.type === 'order_dropdown' ? (
                    <OrderDropdownResultList orders={message.data.orders || []} />
                  ) : message.type === 'error_card' ? (
                    <div className="rounded-3xl border border-rose-100 bg-rose-50 px-3 py-1.5 text-sm font-bold text-rose-700">{message.text}</div>
                  ) : null}
                  <p className={`px-2 text-[10px] font-bold text-slate-400 ${isUser ? 'text-right' : 'text-left'}`}>{new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                </div>
              </div>
            );
          })
        )}

        {isThinking && (
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-sm">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
            <div className="rounded-full border border-blue-100 bg-blue-50 px-3.5 py-1.5 text-xs font-black uppercase tracking-wider text-blue-700">{stageText}</div>
          </div>
        )}
      </div>

      <div className="border-t border-slate-200 bg-white p-2.5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-1 shadow-sm focus-within:border-blue-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-50">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleTextareaKeyDown}
            disabled={isThinking}
            placeholder="Type customer details, payment info, address, or order commands..."
            className="max-h-36 min-h-[2rem] w-full resize-none bg-transparent px-2 py-1 text-sm font-semibold leading-6 text-slate-900 outline-none placeholder:text-slate-400"
          />
          <div className="flex items-center justify-between gap-2 border-t border-slate-200 px-1 pt-1">
            <div className="hidden items-center gap-2 text-[11px] font-bold text-slate-400 sm:flex">
              <Sparkles className="h-3.5 w-3.5 text-blue-600" /> Enter sends · Shift+Enter new line
            </div>
            <button onClick={() => handleSendMessage()} disabled={!input.trim() || isThinking} className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-slate-950 px-2.5 py-1 text-[10px] font-black text-white shadow-lg shadow-slate-200 transition hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400">
              <Send className="h-3 w-3" /> Send
            </button>
          </div>
        </div>
      </div>

      <OrderConfirmationSheet isOpen={isConfirmOpen} onClose={() => setIsConfirmOpen(false)} />
    </div>
  );
}

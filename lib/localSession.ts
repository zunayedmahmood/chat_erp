// lib/localSession.ts
import { AiSocialSession, AiChatMessage } from '../types/ai-social';
import { CustomerDraft, AddressDraft, PaymentDraft, OrderItem } from '../types/deshio';

const KEYS = {
  SESSION: 'deshioAiSocial.session.v1',
  MESSAGES: 'deshioAiSocial.messages.v1',
  DRAFT: 'deshioAiSocial.draft.v1',
  COMPRESSED_CONTEXT: 'deshioAiSocial.compressedContext.v1',
  LAST_CONFIRMED: 'deshioAiSocial.lastConfirmedOrder.v1',
};

export const localSessionHelper = {
  // --- Global AI Session ---
  getSession(): Partial<AiSocialSession> | null {
    if (typeof window === 'undefined') return null;
    try {
      const data = localStorage.getItem(KEYS.SESSION);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error('Failed to parse local session:', e);
      return null;
    }
  },

  saveSession(session: Partial<AiSocialSession>): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(KEYS.SESSION, JSON.stringify(session));
    } catch (e) {
      console.error('Failed to save local session:', e);
    }
  },

  // --- Messages Timeline ---
  getMessages(): AiChatMessage[] {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem(KEYS.MESSAGES);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Failed to parse local messages:', e);
      return [];
    }
  },

  saveMessages(messages: AiChatMessage[]): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(KEYS.MESSAGES, JSON.stringify(messages));
    } catch (e) {
      console.error('Failed to save local messages:', e);
    }
  },

  // --- Draft State (Cart, Customer, Address, Payment, Totals) ---
  getDraft(): {
    cart: OrderItem[];
    customerDraft: CustomerDraft;
    addressDraft: AddressDraft;
    paymentDraft: PaymentDraft;
    totals?: any;
  } | null {
    if (typeof window === 'undefined') return null;
    try {
      const data = localStorage.getItem(KEYS.DRAFT);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error('Failed to parse local draft:', e);
      return null;
    }
  },

  saveDraft(draft: {
    cart: OrderItem[];
    customerDraft: CustomerDraft;
    addressDraft: AddressDraft;
    paymentDraft: PaymentDraft;
    totals?: any;
  }): void {
    if (typeof window === 'undefined') return;
    try {
      const { advance_amount, amount, ...safePaymentDraft } = draft.paymentDraft || {};
      const safeDraft = {
        ...draft,
        paymentDraft: safePaymentDraft,
        totals: undefined,
      };
      localStorage.setItem(KEYS.DRAFT, JSON.stringify(safeDraft));
    } catch (e) {
      console.error('Failed to save local draft:', e);
    }
  },

  // --- Compressed Context for Gemini Ping-Pong ---
  getCompressedContext(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(KEYS.COMPRESSED_CONTEXT);
  },

  saveCompressedContext(context: string): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(KEYS.COMPRESSED_CONTEXT, context);
  },

  // --- Last Confirmed Order ---
  getLastConfirmedOrder(): any | null {
    if (typeof window === 'undefined') return null;
    try {
      const data = localStorage.getItem(KEYS.LAST_CONFIRMED);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error('Failed to parse last confirmed order:', e);
      return null;
    }
  },

  saveLastConfirmedOrder(order: any): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(KEYS.LAST_CONFIRMED, JSON.stringify(order));
    } catch (e) {
      console.error('Failed to save last confirmed order:', e);
    }
  },

  // --- Reset All Ephemeral Sessions ---
  clearAllSessionData(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(KEYS.SESSION);
    localStorage.removeItem(KEYS.MESSAGES);
    localStorage.removeItem(KEYS.DRAFT);
    localStorage.removeItem(KEYS.COMPRESSED_CONTEXT);
    // Note: We preserve LAST_CONFIRMED for receipt visual feedback, unless starting completely fresh
  },

  clearEverything(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(KEYS.SESSION);
    localStorage.removeItem(KEYS.MESSAGES);
    localStorage.removeItem(KEYS.DRAFT);
    localStorage.removeItem(KEYS.COMPRESSED_CONTEXT);
    localStorage.removeItem(KEYS.LAST_CONFIRMED);
  }
};

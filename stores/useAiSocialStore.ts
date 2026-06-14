// stores/useAiSocialStore.ts
import { create } from 'zustand';
import { AiSocialSession, AiChatMessage, MissingField, ValidationState, InvoicePreview } from '../types/ai-social';
import { CustomerDraft, AddressDraft, PaymentDraft, OrderItem, OrderTotals, CreatedOrderSummary } from '../types/deshio';
import { localSessionHelper } from '../lib/localSession';
import apiClient from '../lib/apiClient';

interface AiSocialState extends AiSocialSession {
  isThinking: boolean;
  thinkingStage: 'parse' | 'validate' | 'preview' | 'confirm' | null;
  
  // Actions
  initSession: () => void;
  setThinking: (isThinking: boolean, stage?: 'parse' | 'validate' | 'preview' | 'confirm' | null) => void;
  addMessage: (message: Omit<AiChatMessage, 'id' | 'timestamp'> & { id?: string; timestamp?: string }) => void;
  clearMessages: (keepDrafts?: boolean) => void;
  
  // Cart Actions
  addToCart: (item: OrderItem) => void;
  removeFromCart: (id: number) => void;
  updateCartItemQty: (id: number, quantity: number) => void;
  updateCartItemDiscount: (id: number, type: 'flat' | 'percentage', amount: number) => void;
  setCart: (cart: OrderItem[]) => void;
  
  // Draft Actions
  updateCustomer: (customer: Partial<CustomerDraft>) => void;
  updateAddress: (address: Partial<AddressDraft>) => void;
  updatePayment: (payment: Partial<PaymentDraft>) => void;
  setMissingFields: (fields: MissingField[]) => void;
  setValidation: (validation: ValidationState) => void;
  setLastPreview: (preview: InvoicePreview | null) => void;
  setCompressedContext: (context: string | null) => void;
  setCreatedOrder: (order: CreatedOrderSummary | null) => void;
  setConfirmToken: (token: string | null) => void;
  
  // General Actions
  updateShippingAndDiscount: (shipping: number, orderDiscount: number) => void;
  resetOrderSession: () => void;
  fetchCustomerHistory: (phone: string) => Promise<void>;
}

const DEFAULT_TOTALS: OrderTotals = {
  subtotal: 0,
  discount: 0,
  shipping: 0,
  vat: 0,
  total: 0,
  due_amount: 0,
};

const DEFAULT_VALIDATION: ValidationState = {
  is_valid: false,
  errors: {},
  warnings: {},
  stock_validated: false,
};


function isSyntheticEmail(email?: string | null, phone?: string | null): boolean {
  if (!email) return false;
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPhone = (phone || '').replace(/\D/g, '');
  return normalizedEmail.endsWith('@deshio.com')
    || normalizedEmail.endsWith('@guest.local')
    || (!!normalizedPhone && normalizedEmail === `${normalizedPhone}@deshio.com`);
}

function cleanCustomerDraft(customer: Partial<CustomerDraft>): Partial<CustomerDraft> {
  const cleaned = { ...customer };
  if (isSyntheticEmail(cleaned.email, cleaned.phone)) {
    cleaned.email = undefined;
  }
  return cleaned;
}

function saveCurrentDraft(state: AiSocialState, overrides: Partial<Pick<AiSocialState, 'cart' | 'customerDraft' | 'addressDraft' | 'paymentDraft' | 'totals'>> = {}) {
  localSessionHelper.saveDraft({
    cart: overrides.cart ?? state.cart,
    customerDraft: overrides.customerDraft ?? state.customerDraft,
    addressDraft: overrides.addressDraft ?? state.addressDraft,
    paymentDraft: overrides.paymentDraft ?? state.paymentDraft,
    totals: overrides.totals ?? state.totals,
  });
}

function calculateLocalTotals(
  cart: OrderItem[],
  shipping: number = 0,
  orderDiscount: number = 0,
  advanceAmount: number = 0,
  vatRate: number = 0.05 // default 5% VAT if not specified
): OrderTotals {
  let subtotal = 0;
  let itemDiscountsTotal = 0;

  cart.forEach((item) => {
    const itemSubtotal = item.price * item.quantity;
    subtotal += itemSubtotal;

    if (item.discount_type === 'percentage') {
      // discount_amount represents the percentage (e.g. 10 for 10%)
      const discountPct = (item.discount_amount || 0) / 100;
      itemDiscountsTotal += itemSubtotal * discountPct;
    } else {
      // flat discount per item or absolute
      itemDiscountsTotal += (item.discount_amount || 0) * item.quantity;
    }
  });

  const totalDiscount = itemDiscountsTotal + orderDiscount;
  const vat = Math.max(0, (subtotal - totalDiscount) * vatRate);
  const total = Math.max(0, subtotal - totalDiscount + shipping + vat);

  return {
    subtotal,
    discount: totalDiscount,
    shipping,
    vat,
    total,
    due_amount: Math.max(0, total - advanceAmount),
  };
}

export const useAiSocialStore = create<AiSocialState>((set, get) => ({
  // State
  sessionId: '',
  activeOrderKey: null,
  messages: [],
  cart: [],
  customerDraft: {},
  addressDraft: {},
  paymentDraft: {},
  totals: DEFAULT_TOTALS,
  missingFields: [],
  validation: DEFAULT_VALIDATION,
  lastPreview: null,
  compressedContext: null,
  confirmToken: null,
  createdOrder: null,
  isThinking: false,
  thinkingStage: null,

  // Actions
  initSession: () => {
    const cachedSession = localSessionHelper.getSession();
    const cachedMessages = localSessionHelper.getMessages();
    const cachedDraft = localSessionHelper.getDraft();
    const cachedContext = localSessionHelper.getCompressedContext();
    const cachedConfirmed = localSessionHelper.getLastConfirmedOrder();

    const sessionId = cachedSession?.sessionId || `session_${Math.random().toString(36).substr(2, 9)}`;
    const activeOrderKey = cachedSession?.activeOrderKey || `draft_${Math.random().toString(36).substr(2, 9)}`;

    const cart = cachedDraft?.cart || [];
    const customerDraft = cleanCustomerDraft(cachedDraft?.customerDraft || {});
    const addressDraft = cachedDraft?.addressDraft || {};
    const paymentDraft = cachedDraft?.paymentDraft ? { ...cachedDraft.paymentDraft, advance_amount: undefined, amount: undefined } : {};
    const totals = calculateLocalTotals(cart, 0, 0, 0);

    const messages = cachedMessages.length > 0 ? cachedMessages : [];

    set({
      sessionId,
      activeOrderKey,
      messages,
      cart,
      customerDraft,
      addressDraft,
      paymentDraft,
      totals,
      compressedContext: cachedContext,
      createdOrder: cachedConfirmed,
    });

    // Save initial state to ensure local consistency
    localSessionHelper.saveSession({ sessionId, activeOrderKey });
    localSessionHelper.saveDraft({
      cart,
      customerDraft,
      addressDraft,
      paymentDraft,
      totals,
    });
  },

  setThinking: (isThinking, stage = null) => {
    set({ isThinking, thinkingStage: stage });
  },

  addMessage: (msg) => {
    const fullMsg: AiChatMessage = {
      id: msg.id || `msg_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: msg.timestamp || new Date().toISOString(),
      role: msg.role,
      type: msg.type,
      text: msg.text,
      data: msg.data,
    };

    const newMessages = [...get().messages, fullMsg];
    set({ messages: newMessages });
    localSessionHelper.saveMessages(newMessages);
  },

  clearMessages: (keepDrafts = true) => {
    set({ messages: [] });
    localSessionHelper.saveMessages([]);
    if (!keepDrafts) {
      get().resetOrderSession();
    }
  },

  addToCart: (item) => {
    const currentCart = get().cart;
    const existingIndex = currentCart.findIndex((i) => i.id === item.id || (i.variant_id && i.variant_id === item.variant_id));
    
    let newCart = [...currentCart];
    if (existingIndex > -1) {
      newCart[existingIndex] = {
        ...newCart[existingIndex],
        quantity: newCart[existingIndex].quantity + item.quantity,
      };
    } else {
      newCart.push(item);
    }

    const currentPayment = get().paymentDraft;
    const currentTotals = get().totals;
    const itemDiscounts = currentCart.reduce((acc, i) => acc + (i.discount_type === 'percentage' ? (i.price * i.quantity * (i.discount_amount || 0) / 100) : (i.discount_amount || 0) * i.quantity), 0);
    const orderDiscount = Math.max(0, currentTotals.discount - itemDiscounts);

    const newTotals = calculateLocalTotals(newCart, currentTotals.shipping, orderDiscount, currentPayment.advance_amount || 0);

    set({ cart: newCart, totals: newTotals });

    localSessionHelper.saveDraft({
      cart: newCart,
      customerDraft: get().customerDraft,
      addressDraft: get().addressDraft,
      paymentDraft: get().paymentDraft,
      totals: newTotals,
    });
  },

  removeFromCart: (id) => {
    const newCart = get().cart.filter((item) => item.id !== id);
    const currentTotals = get().totals;
    const currentPayment = get().paymentDraft;
    const itemDiscounts = get().cart.reduce((acc, i) => acc + (i.discount_type === 'percentage' ? (i.price * i.quantity * (i.discount_amount || 0) / 100) : (i.discount_amount || 0) * i.quantity), 0);
    const orderDiscount = Math.max(0, currentTotals.discount - itemDiscounts);

    const newTotals = calculateLocalTotals(newCart, currentTotals.shipping, orderDiscount, currentPayment.advance_amount || 0);

    set({ cart: newCart, totals: newTotals });
    localSessionHelper.saveDraft({
      cart: newCart,
      customerDraft: get().customerDraft,
      addressDraft: get().addressDraft,
      paymentDraft: get().paymentDraft,
      totals: newTotals,
    });
  },

  updateCartItemQty: (id, quantity) => {
    if (quantity <= 0) {
      get().removeFromCart(id);
      return;
    }

    const newCart = get().cart.map((item) => (item.id === id ? { ...item, quantity } : item));
    const currentTotals = get().totals;
    const currentPayment = get().paymentDraft;
    const itemDiscounts = get().cart.reduce((acc, i) => acc + (i.discount_type === 'percentage' ? (i.price * i.quantity * (i.discount_amount || 0) / 100) : (i.discount_amount || 0) * i.quantity), 0);
    const orderDiscount = Math.max(0, currentTotals.discount - itemDiscounts);

    const newTotals = calculateLocalTotals(newCart, currentTotals.shipping, orderDiscount, currentPayment.advance_amount || 0);

    set({ cart: newCart, totals: newTotals });
    localSessionHelper.saveDraft({
      cart: newCart,
      customerDraft: get().customerDraft,
      addressDraft: get().addressDraft,
      paymentDraft: get().paymentDraft,
      totals: newTotals,
    });
  },

  updateCartItemDiscount: (id, type, amount) => {
    const newCart = get().cart.map((item) =>
      item.id === id ? { ...item, discount_type: type, discount_amount: amount } : item
    );
    const currentTotals = get().totals;
    const currentPayment = get().paymentDraft;
    const itemDiscounts = get().cart.reduce((acc, i) => acc + (i.discount_type === 'percentage' ? (i.price * i.quantity * (i.discount_amount || 0) / 100) : (i.discount_amount || 0) * i.quantity), 0);
    const orderDiscount = Math.max(0, currentTotals.discount - itemDiscounts);

    const newTotals = calculateLocalTotals(newCart, currentTotals.shipping, orderDiscount, currentPayment.advance_amount || 0);

    set({ cart: newCart, totals: newTotals });
    localSessionHelper.saveDraft({
      cart: newCart,
      customerDraft: get().customerDraft,
      addressDraft: get().addressDraft,
      paymentDraft: get().paymentDraft,
      totals: newTotals,
    });
  },

  setCart: (cart) => {
    const currentTotals = get().totals;
    const currentPayment = get().paymentDraft;
    const itemDiscounts = get().cart.reduce((acc, i) => acc + (i.discount_type === 'percentage' ? (i.price * i.quantity * (i.discount_amount || 0) / 100) : (i.discount_amount || 0) * i.quantity), 0);
    const orderDiscount = Math.max(0, currentTotals.discount - itemDiscounts);

    const newTotals = calculateLocalTotals(cart, currentTotals.shipping, orderDiscount, currentPayment.advance_amount || 0);
    set({ cart, totals: newTotals });
    localSessionHelper.saveDraft({
      cart,
      customerDraft: get().customerDraft,
      addressDraft: get().addressDraft,
      paymentDraft: get().paymentDraft,
      totals: newTotals,
    });
  },

  updateCustomer: (customer) => {
    const oldPhone = get().customerDraft.phone;
    const newCustomer = cleanCustomerDraft({ ...get().customerDraft, ...customer });
    set({ customerDraft: newCustomer });
    saveCurrentDraft(get(), { customerDraft: newCustomer });

    if (customer.phone && customer.phone !== oldPhone) {
      get().fetchCustomerHistory(customer.phone);
    }
  },

  updateAddress: (address) => {
    const newAddress = { ...get().addressDraft, ...address };
    set({ addressDraft: newAddress });
    localSessionHelper.saveDraft({
      cart: get().cart,
      customerDraft: get().customerDraft,
      addressDraft: newAddress,
      paymentDraft: get().paymentDraft,
      totals: get().totals,
    });
  },

  updatePayment: (payment) => {
    const newPayment = { ...get().paymentDraft, ...payment };
    
    // Auto-update due amount depending on paid advance
    const totals = get().totals;
    const advance = newPayment.advance_amount || 0;
    const due_amount = Math.max(0, totals.total - advance);

    const newTotals = { ...totals, due_amount };

    set({
      paymentDraft: newPayment,
      totals: newTotals,
    });
    
    localSessionHelper.saveDraft({
      cart: get().cart,
      customerDraft: get().customerDraft,
      addressDraft: get().addressDraft,
      paymentDraft: newPayment,
      totals: newTotals,
    });
  },

  setMissingFields: (fields) => {
    set({ missingFields: fields });
  },

  setValidation: (validation) => {
    set({ validation });
  },

  setLastPreview: (preview) => {
    set({ lastPreview: preview });
  },

  setCompressedContext: (context) => {
    set({ compressedContext: context });
    if (context) {
      localSessionHelper.saveCompressedContext(context);
    } else {
      localStorage.removeItem('deshioAiSocial.compressedContext.v1');
    }
  },

  setCreatedOrder: (order) => {
    set({ createdOrder: order });
    if (order) {
      localSessionHelper.saveLastConfirmedOrder(order);
    } else {
      localStorage.removeItem('deshioAiSocial.lastConfirmedOrder.v1');
    }
  },

  setConfirmToken: (token) => {
    set({ confirmToken: token });
  },

  updateShippingAndDiscount: (shipping, orderDiscount) => {
    const newTotals = calculateLocalTotals(get().cart, shipping, orderDiscount, get().paymentDraft.advance_amount || 0);
    set({ totals: newTotals });
    localSessionHelper.saveDraft({
      cart: get().cart,
      customerDraft: get().customerDraft,
      addressDraft: get().addressDraft,
      paymentDraft: get().paymentDraft,
      totals: newTotals,
    });
  },

  resetOrderSession: () => {
    const newOrderKey = `draft_${Math.random().toString(36).substr(2, 9)}`;
    const freshCart: OrderItem[] = [];
    const freshCustomer = {};
    const freshAddress = {};
    const freshPayment = {};

    set({
      activeOrderKey: newOrderKey,
      cart: freshCart,
      customerDraft: freshCustomer,
      addressDraft: freshAddress,
      paymentDraft: freshPayment,
      totals: DEFAULT_TOTALS,
      missingFields: [],
      validation: DEFAULT_VALIDATION,
      lastPreview: null,
      compressedContext: null,
      confirmToken: null,
      createdOrder: null,
    });

    localSessionHelper.saveSession({ sessionId: get().sessionId, activeOrderKey: newOrderKey });
    localSessionHelper.saveDraft({
      cart: freshCart,
      customerDraft: freshCustomer,
      addressDraft: freshAddress,
      paymentDraft: freshPayment,
      totals: DEFAULT_TOTALS,
    });
    localStorage.removeItem('deshioAiSocial.compressedContext.v1');
    localStorage.removeItem('deshioAiSocial.lastConfirmedOrder.v1');
  },

  fetchCustomerHistory: async (phone: string) => {
    const cleanPhone = (phone || '').replace(/\D/g, '');
    if (!cleanPhone) return;
    try {
      const response = await apiClient.get(`/customers/by-phone?phone=${encodeURIComponent(cleanPhone)}`);
      const customer = response.data?.data || null;
      if (!customer) return;

      const currentCustomer = get().customerDraft;
      const nextCustomer = cleanCustomerDraft({
        ...currentCustomer,
        id: currentCustomer.id || customer.id,
        name: currentCustomer.name || customer.name || undefined,
        email: currentCustomer.email || customer.email || undefined,
        phone: currentCustomer.phone || customer.phone || cleanPhone,
        social_id: currentCustomer.social_id || customer.social_id || customer.social_profiles?.social_id || undefined,
      });

      const addresses = Array.isArray(customer.addresses) ? customer.addresses : [];
      const address = addresses.find((addr: any) => addr.is_default_shipping) || addresses[0] || null;
      const currentAddress = get().addressDraft;
      const nextAddress = address ? {
        ...currentAddress,
        address_line_1: currentAddress.address_line_1 || address.address_line_1 || undefined,
        city: currentAddress.city || address.city || undefined,
        district: currentAddress.district || address.district || address.city || undefined,
        division: currentAddress.division || address.division || address.state || undefined,
        postal_code: currentAddress.postal_code || address.postal_code || undefined,
        pathao_city_id: currentAddress.pathao_city_id || address.pathao_city_id || undefined,
        pathao_zone_id: currentAddress.pathao_zone_id || address.pathao_zone_id || undefined,
        pathao_area_id: currentAddress.pathao_area_id || address.pathao_area_id || undefined,
      } : currentAddress;

      set({ customerDraft: nextCustomer, addressDraft: nextAddress });
      saveCurrentDraft(get(), { customerDraft: nextCustomer, addressDraft: nextAddress });
    } catch (e) {
      console.error('Failed to fetch customer details by phone:', e);
    }
  },
}));

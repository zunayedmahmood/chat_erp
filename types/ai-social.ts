// types/ai-social.ts
import { CustomerDraft, AddressDraft, PaymentDraft, OrderItem, OrderTotals, CreatedOrderSummary } from './deshio';

export type MessageRole = 'user' | 'assistant' | 'system';

export type MessageType = 
  | 'user_text' 
  | 'assistant_text' 
  | 'invoice_preview' 
  | 'missing_fields_form' 
  | 'order_dropdown' 
  | 'order_detail' 
  | 'system_event' 
  | 'error_card';

export interface AiChatMessage {
  id: string;
  role: MessageRole;
  type: MessageType;
  text: string;
  timestamp: string;
  data?: any; // generic placeholder for parsed payload structures (e.g. invoice items, list of orders, missing fields)
}

export interface MissingField {
  field_key: string; // e.g. "customer.phone", "address.city", "payment.method_id"
  label: string;
  description?: string;
  is_missing: boolean;
  current_value?: any;
}

export interface ValidationState {
  is_valid: boolean;
  errors: Record<string, string[]>;
  warnings: Record<string, string[]>;
  stock_validated: boolean;
}

export interface InvoicePreview {
  items: OrderItem[];
  customer: CustomerDraft;
  address: AddressDraft;
  payment: PaymentDraft;
  totals: OrderTotals;
  notes?: string;
}

export interface AiSocialSession {
  sessionId: string;
  activeOrderKey: string | null; // UUID or temporary order draft ID
  messages: AiChatMessage[];
  cart: OrderItem[];
  customerDraft: CustomerDraft;
  addressDraft: AddressDraft;
  paymentDraft: PaymentDraft;
  totals: OrderTotals;
  missingFields: MissingField[];
  validation: ValidationState;
  lastPreview: InvoicePreview | null;
  compressedContext: string | null; // the compressed chat/AI context returned from backend
  confirmToken: string | null;
  createdOrder: CreatedOrderSummary | null;
}

export type AiDeskBlockType =
  | 'assistant_text'
  | 'product_search_results'
  | 'order_list'
  | 'order_detail'
  | 'customer_card'
  | 'social_order_invoice'
  | 'payment_split'
  | 'missing_fields'
  | 'intent_library'
  | 'error_card';

export interface AiDeskBlock {
  type: AiDeskBlockType;
  title?: string;
  text?: string;
  query?: string;
  selected_product_id?: number | null;
  products?: any[];
  orders?: any[];
  customer?: any;
  draft?: any;
  validation?: any;
  payment?: any;
  totals?: any;
  fields?: any[];
  hierarchy?: Record<string, any>;
  filters?: Record<string, any>;
  meta?: Record<string, any>;
  details?: any;
}

export interface AiDeskMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  blocks?: AiDeskBlock[];
  timestamp: string;
  intent?: string;
}

export interface AiDeskContext {
  active_task?: string;
  active_draft?: any;
  active_customer_phone?: string | null;
  last_product_searches?: any[];
  last_order_query?: any;
}

// types/deshio.ts

export interface CustomerDraft {
  id?: number;
  name?: string;
  email?: string;
  phone?: string;
  social_id?: string; // Messenger ID, Facebook Page User ID, etc.
}

export interface AddressDraft {
  address_line_1?: string;
  city?: string;
  district?: string;
  division?: string;
  postal_code?: string;
  pathao_city_id?: number | string;
  pathao_zone_id?: number | string;
  pathao_area_id?: number | string;
  is_international?: boolean;
}

export interface PaymentDraft {
  option?: 'full' | 'partial' | 'installment' | 'advance' | 'cod';
  method_id?: number | string; // maps to standard PaymentMethod id
  method_name?: string;
  amount?: number;
  advance_amount?: number;
  transaction_reference?: string;
  notes?: string;
}

export interface OrderItem {
  id: number;
  product_id: number;
  variant_id?: number;
  name: string;
  sku: string;
  price: number;
  quantity: number;
  discount_type?: 'flat' | 'percentage';
  discount_amount?: number; // per-unit or line total discount
  total_discount?: number;
  available_stock?: number;
  image?: string | null;
}

export interface OrderTotals {
  subtotal: number;       // sum of item price * qty before discount
  discount: number;       // sum of item discounts + order-level discounts
  shipping: number;       // shipping amount
  vat: number;            // VAT
  total: number;          // subtotal - discount + shipping + vat
  due_amount: number;     // total - paid_amount (or total - advance_amount)
}

export interface ProductVariant {
  id: number;
  product_id: number;
  name: string;
  sku: string;
  color?: string;
  size?: string;
  price?: number;
  stock_quantity?: number;
  image?: string | null;
}

export interface ProductGroup {
  id: number;
  name: string;
  sku: string;
  description?: string;
  price: number;
  image?: string | null;
  stock_quantity?: number;
  category_id?: number;
  category_name?: string;
  variants: ProductVariant[];
}

export interface PaymentMethod {
  id: number;
  name: string;
  code: string; // 'cash', 'bkash', 'rocket', 'sslcommerz', 'bank_transfer', etc.
  type: string; // 'cash', 'mobile_banking', 'gateway', 'bank'
  is_active: boolean;
}

export interface CreatedOrderSummary {
  id: number;
  order_number: string;
  total_amount: number;
  payment_status: string;
  status: string;
  created_at: string;
}

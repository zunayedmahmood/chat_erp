'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Package, ShoppingCart } from 'lucide-react';
import { OrderItem, ProductGroup, ProductVariant } from '../../types/deshio';
import { formatCurrency } from '../../lib/formatters';
import { useAiSocialStore } from '../../stores/useAiSocialStore';

interface ProductResultCardProps {
  product: ProductGroup;
}

export default function ProductResultCard({ product }: ProductResultCardProps) {
  const addToCart = useAiSocialStore((state) => state.addToCart);
  const addMessage = useAiSocialStore((state) => state.addMessage);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(product.variants?.[0] || null);
  const [quantity, setQuantity] = useState(1);
  const [discountType, setDiscountType] = useState<'flat' | 'percentage'>('flat');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [isAdded, setIsAdded] = useState(false);

  useEffect(() => {
    setSelectedVariant(product.variants?.[0] || null);
    setQuantity(1);
    setDiscountAmount(0);
  }, [product]);

  const priceToDisplay = selectedVariant?.price || product.price || 0;
  const stockToDisplay = selectedVariant ? selectedVariant.stock_quantity : product.stock_quantity;
  const isOutOfStock = stockToDisplay !== undefined && stockToDisplay <= 0;

  const handleAddToCart = () => {
    const item: OrderItem = {
      id: selectedVariant ? selectedVariant.id : product.id,
      product_id: product.id,
      variant_id: selectedVariant?.id,
      name: selectedVariant ? `${product.name} (${[selectedVariant.color, selectedVariant.size].filter(Boolean).join(' / ')})` : product.name,
      sku: selectedVariant?.sku || product.sku,
      price: priceToDisplay,
      quantity,
      discount_type: discountAmount > 0 ? discountType : undefined,
      discount_amount: discountAmount > 0 ? discountAmount : undefined,
      available_stock: stockToDisplay,
      image: selectedVariant?.image || product.image,
    };

    addToCart(item);
    addMessage({ role: 'system', type: 'system_event', text: `Added ${quantity}x ${item.name} to the order draft.`, data: { item } });
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1200);
  };

  return (
    <article className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-slate-200/70">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        {product.image ? (
          <img src={product.image} alt={product.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-slate-400">
            <Package className="mb-2 h-10 w-10" />
            <span className="text-[10px] font-black uppercase tracking-wider">No image</span>
          </div>
        )}

        <div className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-700 shadow-sm backdrop-blur">
          {product.category_name || 'General'}
        </div>

        {typeof stockToDisplay === 'number' && (
          <div className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider shadow-sm backdrop-blur ${isOutOfStock ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>
            {isOutOfStock ? 'Stock out' : `${stockToDisplay} in stock`}
          </div>
        )}

        {isOutOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-sm">
            <span className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-black text-rose-700">
              <AlertCircle className="h-4 w-4" /> Unavailable
            </span>
          </div>
        )}
      </div>

      <div className="p-4">
        <h4 className="line-clamp-2 min-h-[2.5rem] text-sm font-black leading-5 text-slate-950">{product.name}</h4>
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="font-mono text-[11px] font-bold text-slate-400">{selectedVariant?.sku || product.sku}</p>
          <p className="text-lg font-black text-slate-950">{formatCurrency(priceToDisplay)}</p>
        </div>

        {product.variants && product.variants.length > 0 && (
          <label className="mt-4 block">
            <span className="mb-1.5 block text-[10px] font-black uppercase tracking-wider text-slate-400">Variant</span>
            <select
              value={selectedVariant?.id || ''}
              onChange={(e) => setSelectedVariant(product.variants.find((variant) => variant.id === Number(e.target.value)) || null)}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50"
            >
              {product.variants.map((variant) => (
                <option key={variant.id} value={variant.id}>
                  {[variant.color, variant.size].filter(Boolean).join(' / ') || variant.name} • Stock {variant.stock_quantity ?? '—'}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="mt-4 grid grid-cols-[0.7fr_1fr] gap-2">
          <div className="flex items-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
            <button type="button" onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-3 py-2 text-sm font-black text-slate-500 hover:bg-white">−</button>
            <input value={quantity} onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))} className="min-w-0 flex-1 bg-transparent text-center text-sm font-black outline-none" />
            <button type="button" onClick={() => setQuantity(quantity + 1)} className="px-3 py-2 text-sm font-black text-slate-500 hover:bg-white">+</button>
          </div>
          <input
            type="number"
            min="0"
            value={discountAmount || ''}
            onChange={(e) => setDiscountAmount(Math.max(0, Number(e.target.value) || 0))}
            placeholder={discountType === 'flat' ? 'Discount ৳' : 'Discount %'}
            className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50"
          />
        </div>

        <div className="mt-2 flex rounded-2xl bg-slate-100 p-1">
          {(['flat', 'percentage'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setDiscountType(type)}
              className={`flex-1 rounded-xl px-2 py-1.5 text-[10px] font-black uppercase tracking-wider ${discountType === type ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500'}`}
            >
              {type === 'flat' ? 'Taka' : 'Percent'}
            </button>
          ))}
        </div>

        <button
          onClick={handleAddToCart}
          disabled={isOutOfStock}
          className={`mt-4 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-black transition ${
            isAdded ? 'bg-emerald-600 text-white' : isOutOfStock ? 'bg-slate-100 text-slate-400' : 'bg-slate-950 text-white hover:bg-slate-800'
          }`}
        >
          {isAdded ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
          {isAdded ? 'Added' : 'Add to cart'}
        </button>
      </div>
    </article>
  );
}

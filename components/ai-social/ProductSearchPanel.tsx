'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Loader2, Package, Search, Scissors, Sparkles } from 'lucide-react';
import apiClient from '../../lib/apiClient';
import { ProductGroup } from '../../types/deshio';
import ProductResultCard from './ProductResultCard';

export default function ProductSearchPanel() {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [catalogType, setCatalogType] = useState<'products' | 'services'>('products');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ProductGroup[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedQuery(query), 350);
    return () => clearTimeout(handler);
  }, [query]);

  const performSearch = useCallback(async (searchQuery: string, type: 'products' | 'services') => {
    setLoading(true);
    setError(null);

    try {
      if (type === 'products') {
        const endpoint = searchQuery.trim() ? `/catalog/search?q=${encodeURIComponent(searchQuery)}` : '/catalog/products';
        const response = await apiClient.get(endpoint);
        const rawData = response.data?.data || response.data;
        let productsArray: any[] = [];
        if (Array.isArray(rawData)) {
          productsArray = rawData;
        } else if (rawData && Array.isArray(rawData.products)) {
          productsArray = rawData.products;
        } else if (rawData && typeof rawData === 'object') {
          productsArray = Object.values(rawData).filter((p: any) => p && typeof p === 'object' && p.id);
        }
        const mapped = productsArray.map((product: any) => ({
          id: product.id,
          name: product.name,
          sku: product.sku || '',
          description: product.description || '',
          price: Number(product.selling_price || product.price || 0),
          image: product.images?.[0]?.image_url || product.image || null,
          stock_quantity: product.stock_quantity ?? (product.in_stock ? 9999 : 0),
          category_id: product.category_id,
          category_name: (typeof product.category === 'object' && product.category ? product.category.title : product.category) || product.category_name || 'General',
          variants: product.variants || [],
        }));
        setResults(mapped);
      } else {
        const response = await apiClient.get('/services/active');
        const rawData = response.data?.data || response.data || [];
        const payload = Array.isArray(rawData) ? rawData : (Array.isArray(rawData.services) ? rawData.services : []);
        const mapped = payload
          .filter((service: any) => !searchQuery.trim() || String(service.name || '').toLowerCase().includes(searchQuery.toLowerCase()))
          .map((service: any) => ({
            id: service.id,
            name: service.name,
            sku: service.service_code || service.code || `SRV-${service.id}`,
            price: Number(service.base_price || service.price || 0),
            image: service.images?.[0]?.image_url || service.image || null,
            stock_quantity: 9999,
            category_name: service.category || 'Service',
            variants: [],
          }));
        setResults(mapped);
      }
    } catch (e: any) {
      setError(e.response?.data?.message || 'Could not load catalog items from the Laravel backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    performSearch(debouncedQuery, catalogType);
  }, [debouncedQuery, catalogType, performSearch]);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-slate-400">Catalog search</p>
            <h3 className="mt-1 text-xl font-black tracking-tight text-slate-950">Find products and services</h3>
            <p className="mt-1 text-sm font-medium text-slate-500">Add items to the draft invoice before asking AI to complete the order.</p>
          </div>
          <div className="hidden h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 sm:flex">
            <Sparkles className="h-5 w-5" />
          </div>
        </div>

        <div className="mt-5 rounded-2xl bg-slate-100 p-1">
          <div className="grid grid-cols-2 gap-1">
            {[
              { key: 'products' as const, label: 'Products', icon: Package },
              { key: 'services' as const, label: 'Services', icon: Scissors },
            ].map((type) => {
              const Icon = type.icon;
              const active = catalogType === type.key;
              return (
                <button
                  key={type.key}
                  onClick={() => setCatalogType(type.key)}
                  className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-black transition ${
                    active ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4" /> {type.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative mt-4">
          {loading ? (
            <Loader2 className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-blue-600" />
          ) : (
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          )}
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={catalogType === 'products' ? 'Search by product name, SKU, category...' : 'Search services...'}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm font-semibold text-slate-900 outline-none transition focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-50"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {error ? (
          <div className="flex gap-3 rounded-2xl border border-rose-100 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        ) : loading && results.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-slate-400">
            <Loader2 className="mb-3 h-8 w-8 animate-spin text-blue-600" />
            <p className="text-sm font-bold">Loading catalog...</p>
          </div>
        ) : results.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Search className="h-6 w-6" />
            </div>
            <p className="text-sm font-black text-slate-700">No items found</p>
            <p className="mt-1 max-w-xs text-xs font-medium leading-5 text-slate-400">Try a different product name, SKU, or switch between products and services.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {results.map((product) => (
              <ProductResultCard key={`${catalogType}-${product.id}`} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, Lock, Mail, ShieldCheck, Sparkles, Loader2 } from 'lucide-react';
import apiClient from '../../lib/apiClient';
import { authHelper } from '../../lib/auth';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (authHelper.isAuthenticated()) router.push('/dashboard');
  }, [router]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;

    setLoading(true);
    setErrorMsg(null);

    try {
      const response = await apiClient.post('/login', { email, password });
      const { access_token } = response.data;
      if (!access_token) throw new Error('Access token not returned from API.');

      const meResponse = await apiClient.get('/me', {
        headers: { Authorization: `Bearer ${access_token}` },
      });

      authHelper.setSession(access_token, meResponse.data);
      router.push('/dashboard');
    } catch (e: any) {
      const backendError = e.response?.data?.message || e.response?.data?.error || 'Authentication failed. Please verify email and password.';
      setErrorMsg(backendError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen overflow-hidden bg-slate-50 text-slate-950">
      <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden border-r border-slate-200 bg-white p-10 lg:flex lg:flex-col lg:justify-between">
          <div className="absolute inset-0 bg-desktop-grid opacity-70" />
          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-xl shadow-slate-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-black tracking-tight">Deshio AI</p>
              <p className="text-xs font-semibold text-slate-400">Order intelligence console</p>
            </div>
          </div>

          <div className="relative z-10 max-w-xl space-y-6">
            <span className="inline-flex rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">Social commerce prototype</span>
            <h1 className="text-5xl font-black tracking-tight text-slate-950">A cleaner command desk for AI-assisted orders.</h1>
            <p className="text-base font-medium leading-8 text-slate-500">
              Search products, draft customer details, parse messy chat messages, and confirm a polished invoice before anything enters the ERP.
            </p>
          </div>

          <div className="relative z-10 grid grid-cols-3 gap-3">
            {['No auto booking', 'Laravel AI gateway', 'Invoice preview'].map((item) => (
              <div key={item} className="rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm backdrop-blur">
                <ShieldCheck className="mb-2 h-4 w-4 text-emerald-600" />
                <p className="text-xs font-bold text-slate-700">{item}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="flex items-center justify-center p-5 md:p-10">
          <div className="w-full max-w-md rounded-[2rem] border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-200/70 md:p-8">
            <div className="mb-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-xl shadow-slate-200 lg:hidden">
                <Sparkles className="h-6 w-6" />
              </div>
              <h2 className="text-2xl font-black tracking-tight text-slate-950">Welcome back</h2>
              <p className="mt-2 text-sm font-medium text-slate-500">Sign in to open the Deshio AI workspace.</p>
            </div>

            {errorMsg && (
              <div className="mb-5 flex gap-3 rounded-2xl border border-rose-100 bg-rose-50 p-3 text-sm font-semibold text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-slate-500">Email address</span>
                <span className="relative block">
                  <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="operator@deshio.com"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm font-semibold text-slate-900 outline-none transition focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-50"
                  />
                </span>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-slate-500">Password</span>
                <span className="relative block">
                  <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm font-semibold text-slate-900 outline-none transition focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-50"
                  />
                </span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 py-3.5 text-sm font-black text-white shadow-xl shadow-slate-200 transition hover:bg-slate-800 disabled:opacity-70"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                {loading ? 'Verifying account...' : 'Enter workspace'}
              </button>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}

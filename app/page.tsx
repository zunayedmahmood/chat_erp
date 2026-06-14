'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { authHelper } from '../lib/auth';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    router.push(authHelper.isAuthenticated() ? '/dashboard' : '/login');
  }, [router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 text-slate-950">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-200/70">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-600" />
        <p className="mt-4 text-xs font-black uppercase tracking-wider text-slate-400">Opening Deshio AI...</p>
      </div>
    </main>
  );
}

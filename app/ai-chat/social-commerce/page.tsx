'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AiSidebar from '../../../components/ai-shell/AiSidebar';
import AiTopbar from '../../../components/ai-shell/AiTopbar';
import WorkspaceSplitPane from '../../../components/ai-social/WorkspaceSplitPane';
import { authHelper } from '../../../lib/auth';

export default function AiChatSocialCommercePage() {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    if (!authHelper.isAuthenticated()) router.push('/login');
    else setIsAuthenticated(true);
  }, [router]);

  if (!isAuthenticated) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-950">
      <AiSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AiTopbar onMenuToggle={() => setSidebarOpen(!sidebarOpen)} title="AI Social Commerce Desk" />
        <main className="min-h-0 flex-1 overflow-hidden bg-desktop-grid p-3 md:p-4">
          <WorkspaceSplitPane />
        </main>
      </div>
    </div>
  );
}

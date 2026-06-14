'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, MessageSquare, LogOut, Sparkles, X, Circle, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { authHelper } from '../../lib/auth';

interface AiSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AiSidebar({ isOpen, onClose }: AiSidebarProps) {
  const pathname = usePathname();
  const user = authHelper.getUserData();
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('deshioAiSidebar.collapsed') : null;
    setIsCollapsed(saved === 'true');
  }, []);

  const toggleCollapsed = () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    if (typeof window !== 'undefined') localStorage.setItem('deshioAiSidebar.collapsed', String(next));
  };

  const menuItems = [
    { label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard', caption: 'Overview' },
    { label: 'Central AI Desk', icon: Sparkles, href: '/ai-chat', caption: 'ERP command center', badge: 'New' },
    { label: 'AI Social Commerce', icon: MessageSquare, href: '/ai-chat/social-commerce', caption: 'Order copilot', badge: 'Prototype' },
  ];

  return (
    <>
      {isOpen && <div onClick={onClose} className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm lg:hidden" />}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-full flex-col border-r border-slate-200 bg-white shadow-2xl shadow-slate-200/70 transition-all duration-300 lg:static lg:z-auto lg:translate-x-0 lg:shadow-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } ${isCollapsed ? 'w-72 lg:w-20' : 'w-72'}`}
      >
        <div className={`border-b border-slate-100 ${isCollapsed ? 'p-3' : 'p-6'}`}>
          <div className={`flex items-start ${isCollapsed ? 'justify-center' : 'justify-between gap-3'}`}>
            <Link href="/dashboard" onClick={onClose} className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'}`} title="Deshio AI">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-lg shadow-slate-300">
                <Sparkles className="h-5 w-5" />
              </div>
              {!isCollapsed && (
                <div>
                  <h1 className="text-sm font-extrabold tracking-tight text-slate-900">Deshio AI</h1>
                  <p className="mt-0.5 text-[11px] font-semibold text-slate-400">Social commerce desk</p>
                </div>
              )}
            </Link>
            <button onClick={onClose} className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 lg:hidden">
              <X className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={toggleCollapsed}
            className="mt-4 hidden w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-black text-slate-600 hover:bg-slate-100 lg:flex"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
            {!isCollapsed && 'Collapse'}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-4">
          {!isCollapsed && <p className="mb-2 px-3 text-[10px] font-black uppercase tracking-[0.22em] text-slate-400">Workspace</p>}
          <div className="space-y-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  title={item.label}
                  className={`group flex items-center ${isCollapsed ? 'justify-center px-2 py-3' : 'justify-between px-3.5 py-3'} rounded-2xl transition-all ${
                    isActive
                      ? 'border border-blue-100 bg-blue-50 text-blue-700 shadow-sm'
                      : 'border border-transparent text-slate-600 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-950'
                  }`}
                >
                  <div className={`flex items-center ${isCollapsed ? '' : 'gap-3'}`}>
                    <div className={`rounded-xl p-2 ${isActive ? 'bg-white text-blue-600 shadow-sm' : 'bg-slate-100 text-slate-500 group-hover:bg-white'}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    {!isCollapsed && (
                      <div>
                        <p className="text-sm font-bold leading-none">{item.label}</p>
                        <p className="mt-1 text-[11px] font-medium text-slate-400">{item.caption}</p>
                      </div>
                    )}
                  </div>
                  {!isCollapsed && (item.badge ? (
                    <span className="rounded-full bg-slate-950 px-2 py-1 text-[9px] font-black uppercase tracking-wider text-white">{item.badge}</span>
                  ) : (
                    isActive && <Circle className="h-2 w-2 fill-blue-500 text-blue-500" />
                  ))}
                </Link>
              );
            })}
          </div>
        </nav>

        <div className={`border-t border-slate-100 bg-slate-50 ${isCollapsed ? 'p-3' : 'p-4'}`}>
          <div className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${isCollapsed ? 'p-2' : 'p-3'}`}>
            <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'}`}>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-sm font-black text-white">
                {user.name ? user.name.charAt(0).toUpperCase() : 'O'}
              </div>
              {!isCollapsed && (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900">{user.name || 'Operator'}</p>
                  <p className="truncate text-[11px] font-medium text-slate-400">{user.email || 'Logged in session'}</p>
                </div>
              )}
            </div>
            <button
              onClick={() => authHelper.logout()}
              className={`${isCollapsed ? 'mt-2 p-2' : 'mt-3 px-3 py-2'} flex w-full items-center justify-center gap-2 rounded-xl border border-rose-100 bg-rose-50 text-xs font-bold text-rose-600 hover:bg-rose-100`}
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
              {!isCollapsed && 'Sign out'}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

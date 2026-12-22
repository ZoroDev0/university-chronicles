'use client';

import React from 'react';
import Link from 'next/link';
import { useFurniRoute } from '../context/FurniRouteContext';
import { ActiveRole } from '../lib/types';
import {
  Truck,
  Store,
  Compass,
  Briefcase,
  Presentation,
  RotateCcw,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function Navbar({ activeTab, setActiveTab }: NavbarProps) {
  const {
    role,
    setRole,
    setIsPresentationOpen,
    startDemoScenario,
    isDemoModeRunning,
    resetAllData,
  } = useFurniRoute();

  const handleRoleChange = (newRole: ActiveRole, targetTab?: string) => {
    setRole(newRole);
    if (targetTab) {
      setActiveTab(targetTab);
    } else {
      if (newRole === 'ops') setActiveTab('dashboard');
      if (newRole === 'shop') setActiveTab('shop');
      if (newRole === 'driver') setActiveTab('driver');
      if (newRole === 'gtm') setActiveTab('gtm-hub');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-900 border-b border-slate-800 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo & Tagline + Back to Home */}
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold border border-slate-700 transition"
              title="Return to Public Website"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Website</span>
            </Link>

            <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => handleRoleChange('ops', 'dashboard')}>
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 ring-1 ring-emerald-400/30">
                <Truck className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-black tracking-tight bg-gradient-to-r from-white via-slate-100 to-emerald-300 bg-clip-text text-transparent">
                    FurniRoute
                  </span>
                  <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    App
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 hidden sm:block">
                  Smarter furniture deliveries. One route, multiple orders.
                </p>
              </div>
            </div>
          </div>

          {/* Role Switcher Pill */}
          <div className="hidden lg:flex items-center bg-slate-800/90 p-1 rounded-xl border border-slate-700/80">
            <button
              onClick={() => handleRoleChange('ops', 'dashboard')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                role === 'ops'
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Ops Manager</span>
            </button>

            <button
              onClick={() => handleRoleChange('shop', 'shop')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                role === 'shop'
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>Furniture Shop</span>
            </button>

            <button
              onClick={() => handleRoleChange('driver', 'driver')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                role === 'driver'
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Driver (Mobile)</span>
            </button>

            <button
              onClick={() => handleRoleChange('gtm', 'gtm-hub')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                role === 'gtm'
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>Business / GTM</span>
            </button>
          </div>

          {/* Action CTAs: DEMO MODE & PRESENTATION MODE */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => startDemoScenario()}
              className={`relative inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all shadow-md ${
                isDemoModeRunning
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 animate-pulse ring-2 ring-amber-300'
                  : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold shadow-emerald-500/25 ring-1 ring-emerald-300/40'
              }`}
              title="Run 8-order 100% capacity end-to-end automated demo scenario"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isDemoModeRunning ? 'DEMO RUNNING' : 'DEMO MODE'}</span>
            </button>

            <button
              onClick={() => setIsPresentationOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-md ring-1 ring-indigo-400/30"
              title="Open full 12-slide case study presentation deck"
            >
              <Presentation className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">PRESENTATION</span>
            </button>

            <button
              onClick={() => {
                if (confirm('Reset demo state to initial seed data?')) {
                  resetAllData();
                }
              }}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 border border-slate-700 transition"
              title="Reset Seed Data"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Sub-navigation bar */}
        <div className="flex items-center overflow-x-auto py-2 border-t border-slate-800 text-xs gap-1 sm:gap-2 scrollbar-none">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3 py-1 rounded-md whitespace-nowrap font-medium transition ${
              activeTab === 'dashboard'
                ? 'bg-slate-800 text-emerald-400 font-semibold border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-3 py-1 rounded-md whitespace-nowrap font-medium transition ${
              activeTab === 'orders'
                ? 'bg-slate-800 text-emerald-400 font-semibold border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Order Pool
          </button>
          <button
            onClick={() => setActiveTab('routes')}
            className={`px-3 py-1 rounded-md whitespace-nowrap font-medium transition ${
              activeTab === 'routes'
                ? 'bg-slate-800 text-emerald-400 font-semibold border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Route Planning
          </button>
          <button
            onClick={() => setActiveTab('shop')}
            className={`px-3 py-1 rounded-md whitespace-nowrap font-medium transition ${
              activeTab === 'shop'
                ? 'bg-slate-800 text-emerald-400 font-semibold border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Shop Portal
          </button>
          <button
            onClick={() => setActiveTab('driver')}
            className={`px-3 py-1 rounded-md whitespace-nowrap font-medium transition ${
              activeTab === 'driver'
                ? 'bg-slate-800 text-emerald-400 font-semibold border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Driver App
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-3 py-1 rounded-md whitespace-nowrap font-medium transition ${
              activeTab === 'analytics'
                ? 'bg-slate-800 text-emerald-400 font-semibold border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Analytics & Unit Economics
          </button>
          <button
            onClick={() => setActiveTab('gtm-hub')}
            className={`px-3 py-1 rounded-md whitespace-nowrap font-medium transition ${
              activeTab === 'gtm-hub'
                ? 'bg-slate-800 text-emerald-400 font-semibold border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            GTM Strategy & BMC
          </button>
          <button
            onClick={() => setActiveTab('story')}
            className={`px-3 py-1 rounded-md whitespace-nowrap font-medium transition ${
              activeTab === 'story'
                ? 'bg-slate-800 text-emerald-400 font-semibold border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            FurniRoute Story (AI Video)
          </button>
        </div>
      </div>
    </header>
  );
}


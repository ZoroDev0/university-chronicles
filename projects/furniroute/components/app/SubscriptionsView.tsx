'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import {
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';


export function SubscriptionsView() {
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/subscriptions')
      .then((res) => res.json())
      .then((data) => {
        if (data.subscriptions) setSubscriptions(data.subscriptions);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8 py-6">
      {/* 1. HEADER */}
      <div className="border-b-2 border-[#0E0F18] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold">
              Showroom Partnership Tiers
            </span>
            <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-mono font-bold uppercase rounded border border-amber-300">
              Demo pricing configuration
            </span>
          </div>
          <h1 className="font-display font-black text-3xl sm:text-4xl text-[#0E0F18] tracking-tight">
            Shop Subscriptions & Access Tiers
          </h1>
          <p className="text-sm sm:text-base text-slate-600 font-normal mt-1">
            Contract tiers, dispatch corridor priorities, and software access configurations for partner showrooms.
          </p>
        </div>
      </div>

      {/* 2. DEMO PRICING CONFIGURATION BANNER */}
      <div className="p-4 bg-amber-50 border-2 border-amber-600 text-amber-900 text-xs font-medium space-y-1">
        <div className="flex items-center gap-2 font-bold">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
          <span>Demo pricing configuration notice:</span>
        </div>
        <p className="text-amber-800 text-[11px] leading-relaxed pl-6">
          During the initial operational pilot, all partner showrooms operate under the flat <strong>₹650 per pooled delivery</strong>. Monthly subscription tier plans shown below represent the planned expansion roadmap for dedicated milk-run reservation slots.
        </p>
      </div>

      {/* 3. TIER CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-white border-2 border-[#0E0F18] shadow-[5px_5px_0px_rgba(14,15,24,0.08)] space-y-4">
          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 font-bold block">
              Active Pilot Tier
            </span>
            <h3 className="font-display font-black text-xl text-[#0E0F18]">
              Pay-Per-Delivery
            </h3>
            <div className="pt-2">
              <span className="font-display font-black text-3xl text-[#0E0F18]">₹0</span>
              <span className="text-xs font-mono text-slate-500"> / month</span>
            </div>
          </div>

          <p className="text-xs text-slate-600 font-sans leading-relaxed">
            Standard pay-as-you-go delivery pooling for independent local furniture retailers.
          </p>

          <div className="space-y-2 pt-2 border-t border-black/[0.08] text-xs font-mono text-slate-700">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>₹650 per pooled delivery</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Standard 14-ft container milk-run</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Digital unboxing POD with photo</span>
            </div>
          </div>

          <div className="pt-2">
            <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold uppercase rounded">
              Current Active Plan (4 Shops)
            </span>
          </div>
        </div>

        <div className="p-6 bg-white border-2 border-emerald-600 shadow-[5px_5px_0px_rgba(5,150,105,0.2)] space-y-4 relative">
          <div className="absolute top-4 right-4">
            <span className="px-2 py-0.5 bg-emerald-600 text-white text-[9px] font-mono font-bold uppercase rounded">
              Recommended
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-700 font-bold block">
              High-Volume Retailers
            </span>
            <h3 className="font-display font-black text-xl text-[#0E0F18]">
              Priority Milk-Run
            </h3>
            <div className="pt-2">
              <span className="font-display font-black text-3xl text-emerald-700">₹4,999</span>
              <span className="text-xs font-mono text-slate-500"> / month</span>
            </div>
          </div>

          <p className="text-xs text-slate-600 font-sans leading-relaxed">
            Reserved morning dispatch priority with discounted per-order pooling rates.
          </p>

          <div className="space-y-2 pt-2 border-t border-black/[0.08] text-xs font-mono text-slate-700">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Discounted ₹550 per pooled order</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Guaranteed 09:30 AM morning departure</span>
            </div>
          </div>

          <div className="pt-2">
            <button
              disabled
              className="w-full py-2 bg-slate-100 text-slate-400 border border-slate-300 font-mono text-xs font-bold uppercase cursor-not-allowed"
            >
              Planned for Q4 Expansion
            </button>
          </div>
        </div>

        <div className="p-6 bg-white border-2 border-[#0E0F18] shadow-[5px_5px_0px_rgba(14,15,24,0.08)] space-y-4">
          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 font-bold block">
              Multi-Showroom Chains
            </span>
            <h3 className="font-display font-black text-xl text-[#0E0F18]">
              Enterprise Corridor
            </h3>
            <div className="pt-2">
              <span className="font-display font-black text-3xl text-[#0E0F18]">₹12,999</span>
              <span className="text-xs font-mono text-slate-500"> / month</span>
            </div>
          </div>

          <p className="text-xs text-slate-600 font-sans leading-relaxed">
            Multi-branch showroom network with dedicated 14-ft container milk-run staging.
          </p>

          <div className="space-y-2 pt-2 border-t border-black/[0.08] text-xs font-mono text-slate-700">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Discounted ₹475 per pooled order</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Dedicated warehouse consolidation dock</span>
            </div>
          </div>

          <div className="pt-2">
            <button
              disabled
              className="w-full py-2 bg-slate-100 text-slate-400 border border-slate-300 font-mono text-xs font-bold uppercase cursor-not-allowed"
            >
              Contact Sales for Fleet Staging
            </button>
          </div>
        </div>
      </div>

      {/* 4. SHOWROOM STATUS TABLE */}
      <div className="border-2 border-[#0E0F18] bg-white overflow-x-auto shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
        <div className="p-4 bg-[#FAF9F5] border-b-2 border-[#0E0F18] flex items-center justify-between">
          <span className="font-display font-black text-lg text-[#0E0F18]">
            Enrolled Partner Showrooms & Billing Status
          </span>
          <span className="text-xs font-mono text-slate-500 font-bold">
            Demo pricing configuration
          </span>
        </div>

        <table className="w-full text-left text-xs font-sans border-collapse">
          <thead>
            <tr className="border-b border-black/[0.08] bg-[#FAF9F5] font-mono text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="p-4">Showroom Partner</th>
              <th className="p-4">Current Tier</th>
              <th className="p-4">Per-Order Fee</th>
              <th className="p-4">Billing Terms</th>
              <th className="p-4">Contract Status</th>
              <th className="p-4">Enrolled Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.08]">
            {loading ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-500 font-mono text-xs">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#0E0F18]" />
                  Loading subscription plans from database...
                </td>
              </tr>
            ) : subscriptions.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400 font-mono text-xs">
                  No active subscriptions found.
                </td>
              </tr>
            ) : (
              subscriptions.map((sub) => (
                <tr key={sub.id} className="hover:bg-[#FAF9F5] transition-colors">
                  <td className="p-4 font-semibold text-slate-800">
                    <span className="block font-bold text-[#0E0F18]">{sub.shopName}</span>
                    <span className="text-[10px] text-slate-400 font-mono">ID: {sub.shopId}</span>
                  </td>
                  <td className="p-4 font-mono font-bold text-[#0E0F18]">
                    {sub.planName} ({sub.tier})
                  </td>
                  <td className="p-4 font-mono font-bold text-emerald-700">
                    ₹{sub.ratePerDelivery} / pooled order
                  </td>
                  <td className="p-4 font-mono text-slate-600">
                    {sub.billingCycle} ({sub.monthlyCommittedVolume} committed)
                  </td>
                  <td className="p-4">
                    <span className="inline-block px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                      {sub.status}
                    </span>
                  </td>
                  <td className="p-4 font-mono text-slate-500">
                    {sub.startDate ? new Date(sub.startDate).toLocaleDateString() : 'Active'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

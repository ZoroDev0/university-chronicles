'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import {
  Store,
  MapPin,
  Phone,
  Mail,
  Package,
  DollarSign,
  Search,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

import { Shop } from '../../lib/db/schema';

export function ShopsManagementView() {
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadShops = () => {
    setLoading(true);
    fetch('/api/shops')
      .then((res) => res.json())
      .then((data) => {
        if (data.shops) {
          setShops(data.shops.map((s: any) => ({
            ...s,
            totalMonthlySpend: Number(s.totalMonthlySpend || 0),
            activeDeliveriesCount: Number(s.activeDeliveriesCount || 0),
          })));
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadShops();
  }, []);

  const toggleStatus = async (shop: Shop, status: 'ACTIVE' | 'PAUSED' | 'SUSPENDED') => {
    try {
      await fetch('/api/shops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...shop, status }),
      });
      setShops((prev) => prev.map((s) => (s.id === shop.id ? { ...s, status } : s)));
    } catch (err) {
      console.error('Error toggling shop status:', err);
    }
  };

  const filteredShops = shops.filter((s) => {
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.cluster.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalMonthlySpendAll = shops.reduce((acc, s) => acc + s.totalMonthlySpend, 0);

  return (
    <div className="space-y-8 py-6">
      {/* 1. HEADER */}
      <div className="border-b-2 border-[#0E0F18] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-1">
            Retail Showroom Network
          </span>
          <h1 className="font-display font-black text-3xl sm:text-4xl text-[#0E0F18] tracking-tight">
            Partner Furniture Shops
          </h1>
          <p className="text-sm sm:text-base text-slate-600 font-normal mt-1">
            Showroom partners participating in shared 14-ft container consolidation corridors.
          </p>
        </div>

        <div className="flex items-center gap-4 font-mono text-xs">
          <div className="p-3 bg-white border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.06)]">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Network Billed</span>
            <span className="font-display font-black text-lg text-[#0E0F18]">
              ₹{totalMonthlySpendAll.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* 2. SEARCH BAR */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center text-xs font-mono">
        <div className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shop, cluster, address..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-black/[0.15] text-xs font-medium outline-none focus:border-[#0E0F18]"
          />
        </div>

        <span className="text-slate-500 font-bold">
          Showing {filteredShops.length} Registered Showrooms
        </span>
      </div>

      {/* 3. SHOPS CARDS */}
      {loading ? (
        <div className="p-12 text-center border-2 border-[#0E0F18] bg-white flex flex-col items-center justify-center gap-3 shadow-[5px_5px_0px_rgba(14,15,24,0.08)]">
          <Loader2 className="w-6 h-6 animate-spin text-[#0E0F18]" />
          <span className="text-xs font-mono font-bold text-slate-500 uppercase">Loading Partner Showrooms from Neon Database...</span>
        </div>
      ) : filteredShops.length === 0 ? (
        <div className="p-12 text-center border-2 border-[#0E0F18] bg-white text-slate-400 font-mono text-xs shadow-[5px_5px_0px_rgba(14,15,24,0.08)]">
          No showrooms found.
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredShops.map((shop) => {
          const currentStatus = shop.status || 'ACTIVE';

          return (
            <div
              key={shop.id}
              className="bg-white border-2 border-[#0E0F18] p-6 shadow-[5px_5px_0px_rgba(14,15,24,0.08)] space-y-5"
            >
              <div className="flex items-start justify-between gap-4 border-b border-black/[0.08] pb-4">
                <div>
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest block">
                    {shop.cluster}
                  </span>
                  <h3 className="font-display font-black text-xl text-[#0E0F18]">
                    {shop.name}
                  </h3>
                </div>

                <select
                  value={currentStatus}
                  onChange={(e) =>
                    toggleStatus(shop, e.target.value as 'ACTIVE' | 'PAUSED' | 'SUSPENDED')
                  }
                  className={`px-2.5 py-1 text-xs font-mono font-bold border rounded outline-none ${
                    currentStatus === 'ACTIVE'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : currentStatus === 'PAUSED'
                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                      : 'bg-rose-50 text-rose-800 border-rose-300'
                  }`}
                >
                  <option value="ACTIVE">● ACTIVE</option>
                  <option value="PAUSED">❚❚ PAUSED</option>
                  <option value="SUSPENDED">✕ SUSPENDED</option>
                </select>
              </div>

              <div className="space-y-2 text-xs font-mono text-slate-600">
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span className="font-sans text-[11px] leading-relaxed text-slate-700">
                    {shop.address}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <a href={`tel:${shop.phone}`} className="hover:underline text-slate-800">
                    {shop.phone}
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <a href={`mailto:${shop.email}`} className="hover:underline text-slate-800">
                    {shop.email}
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-black/[0.08] font-mono text-xs">
                <div className="p-3 bg-[#FAF9F5] border border-black/[0.1] space-y-0.5">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">
                    Active Deliveries
                  </span>
                  <span className="font-display font-black text-xl text-[#0E0F18]">
                    {shop.activeDeliveriesCount}
                  </span>
                </div>
                <div className="p-3 bg-[#FAF9F5] border border-black/[0.1] space-y-0.5">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">
                    Total Billed
                  </span>
                  <span className="font-display font-black text-xl text-emerald-800">
                    ₹{shop.totalMonthlySpend.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <Link
                  href={`/app/orders?shop=${shop.id}`}
                  className="text-xs font-mono font-bold text-slate-700 hover:text-[#0E0F18] underline flex items-center gap-1"
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>View Showroom Deliveries →</span>
                </Link>
                <Link
                  href={`/app/invoices?shop=${shop.id}`}
                  className="text-xs font-mono font-bold text-slate-700 hover:text-[#0E0F18] underline flex items-center gap-1"
                >
                  <DollarSign className="w-3.5 h-3.5" />
                  <span>Invoices</span>
                </Link>
              </div>
            </div>
          );
        })}
      </div>
      )}
    </div>
  );
}

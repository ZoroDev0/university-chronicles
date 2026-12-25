'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Truck, ShieldCheck, TrendingUp, Users, DollarSign, Clock } from 'lucide-react';


export function OwnerAdminView() {
  const [data, setData] = useState<any>({
    kpis: {
      totalOrders: 42,
      activeRoutes: 6,
      deliveredOrders: 28,
      totalRevenue: 284600,
      activeVehicles: 3,
      vehicleUtilization: 87.5,
    },
    activeRoutes: [],
    recentOrders: [],
  });
  const [loading, setLoading] = useState(true);
  const [shops, setShops] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/shops')
      .then((res) => res.json())
      .then((d) => setShops(Array.isArray(d.shops) ? d.shops : []))
      .catch((err) => console.error(err));
    fetch('/api/audit')
      .then((res) => res.json())
      .then((d) => setAuditLogs(Array.isArray(d.auditLogs) ? d.auditLogs : []))
      .catch((err) => console.error(err));
  }, []);

  useEffect(() => {
    fetch('/api/dashboard')
      .then((res) => res.json())
      .then((d) => {
        if (d.kpis) setData(d);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const { kpis, activeRoutes, recentOrders } = data;

  return (
    <div className="space-y-16 py-8">
      {/* Editorial Header */}
      <div className="border-b-2 border-[#0E0F18] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-1">
            Executive Command Suite
          </span>
          <h1 className="font-display font-black text-4xl sm:text-5xl text-[#0E0F18] tracking-tight">
            FurniRoute Operations
          </h1>
          <p className="text-sm font-mono text-slate-500 mt-1 uppercase font-bold">
            TODAY · 05 OCTOBER 2026 · REGIONAL CORRIDOR OVERVIEW
          </p>
        </div>

        <span className="px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-300 font-mono text-xs font-bold self-start sm:self-auto">
          ● PLATFORM HEALTH 100%
        </span>
      </div>

      {/* Main Business Metrics Strip (Section 7 in Prompt) */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-8 border-b-2 border-[#0E0F18] pb-10">
        <div className="space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold block">
            ACTIVE ORDERS
          </span>
          <span className="font-display font-black text-4xl sm:text-5xl text-[#0E0F18] block tracking-tight">{kpis.totalOrders || 42}</span>
          <span className="text-xs text-slate-500 font-medium">Network payload</span>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold block">
            ACTIVE ROUTES
          </span>
          <span className="font-display font-black text-4xl sm:text-5xl text-[#0E0F18] block tracking-tight">{kpis.activeRoutes || 1}</span>
          <span className="text-xs text-slate-500 font-medium">Scheduled runs</span>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold block">
            DELIVERIES TODAY
          </span>
          <span className="font-display font-black text-4xl sm:text-5xl text-[#0E0F18] block tracking-tight">
            38
          </span>
          <span className="text-xs text-slate-500 font-medium">Completed or in transit</span>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-emerald-700 font-bold block">
            VEHICLE UTILIZATION
          </span>
          <span className="font-display font-black text-4xl sm:text-5xl text-emerald-700 block tracking-tight">
            87%
          </span>
          <span className="text-xs text-slate-500 font-medium">Optimal density</span>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-[#0E0F18] font-bold block">
            REVENUE
          </span>
          <span className="font-display font-black text-4xl sm:text-5xl text-[#0E0F18] block tracking-tight">
            ₹24,700
          </span>
          <span className="text-xs text-slate-500 font-medium">Gross dispatch fees</span>
        </div>
      </div>

      {/* LIVE OPERATIONS — LARGE ROWS (Section 7 in Prompt) */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-black/[0.08] pb-3">
          <h2 className="font-display font-black text-2xl text-[#0E0F18]">
            Live Operations Corridors
          </h2>
          <span className="text-xs font-mono text-slate-400 font-bold">
            Real-time Milk-Run Telemetry
          </span>
        </div>

        <div className="border-2 border-[#0E0F18] bg-white divide-y-2 divide-[#0E0F18] shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
          {[
            {
              code: 'FR-001',
              corridor: 'KHARGHAR → BELAPUR → NERUL',
              orders: '6 / 8 ORDERS',
              util: '75% UTILIZED',
              status: 'IN TRANSIT',
              driver: 'Sanjay Yadav (14-ft Truck MH-43-AK-2901)',
              statusColor: 'bg-emerald-50 text-emerald-800 border-emerald-300',
            },
            {
              code: 'FR-002',
              corridor: 'PANVEL → KHARGHAR CORRIDOR',
              orders: '8 / 8 ORDERS',
              util: '100% UTILIZED',
              status: 'DISPATCHED',
              driver: 'Ramesh Gaikwad (14-ft Truck MH-43-AK-5820)',
              statusColor: 'bg-blue-50 text-blue-800 border-blue-300',
            },
            {
              code: 'FR-003',
              corridor: 'TURBHE → VASHI SECTOR 17 SPINE',
              orders: '4 / 8 ORDERS',
              util: '50% UTILIZED',
              status: 'STAGING',
              driver: 'Mahesh Shinde (14-ft Truck MH-43-BF-1092)',
              statusColor: 'bg-amber-50 text-amber-800 border-amber-300',
            },
          ].map((op) => (
            <div key={op.code} className="p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-3 space-y-1">
                <span className="text-xs font-mono font-bold text-slate-400 uppercase block">Vehicle Unit</span>
                <h3 className="font-display font-black text-3xl text-[#0E0F18]">
                  {op.code}
                </h3>
                <p className="text-xs font-mono text-slate-500">{op.driver}</p>
              </div>

              <div className="lg:col-span-4 space-y-1">
                <span className="text-xs font-mono font-bold uppercase text-slate-400 block">Arterial Route</span>
                <span className="font-display font-extrabold text-xl text-[#0E0F18] block tracking-tight">
                  {op.corridor}
                </span>
                <span className="text-xs text-slate-500 font-mono">Contiguous highway drops</span>
              </div>

              <div className="lg:col-span-3 space-y-1">
                <span className="text-xs font-mono font-bold uppercase text-slate-400 block">Load Density</span>
                <div className="flex items-baseline gap-2">
                  <span className="font-display font-black text-2xl text-[#0E0F18]">{op.orders}</span>
                  <span className="text-xs font-bold text-emerald-700">({op.util})</span>
                </div>
              </div>

              <div className="lg:col-span-2 text-right">
                <span className={`inline-block px-3 py-1 font-mono text-xs font-extrabold uppercase border ${op.statusColor}`}>
                  {op.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Network Retailers Summary */}
      <div className="space-y-6">
        <h2 className="font-display font-black text-2xl text-[#0E0F18]">
          Participating Retail Showrooms ({shops.length})
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {shops.map((shp) => (
            <div key={shp.id} className="p-6 bg-white border-2 border-[#0E0F18] space-y-3">
              <span className="text-[11px] font-mono font-bold uppercase text-slate-400 block">
                {shp.cluster}
              </span>
              <h4 className="font-display font-extrabold text-lg text-[#0E0F18]">
                {shp.name}
              </h4>
              <div className="pt-2 border-t border-black/[0.06] text-xs font-mono text-slate-600 space-y-1">
                <div>Active Dispatches: <strong className="text-[#0E0F18]">{shp.activeDeliveriesCount}</strong></div>
                <div>Monthly Spend: <strong className="text-[#0E0F18]">₹{shp.totalMonthlySpend}</strong></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Audit Log Stream */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-black/[0.08] pb-3">
          <h2 className="font-display font-black text-2xl text-[#0E0F18]">
            System Audit Trail
          </h2>
          <span className="text-xs font-mono text-slate-400 font-bold">
            Immutable Event Log
          </span>
        </div>

        <div className="border-2 border-[#0E0F18] bg-white divide-y divide-black/[0.08] text-xs font-mono">
          {auditLogs.map((log) => (
            <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="px-2 py-0.5 bg-[#FAF9F5] border border-black/[0.1] font-bold text-[10px]">
                  {log.action}
                </span>
                <span className="text-slate-700">
                  <strong>{log.userName}</strong> modified {log.entity} #{log.entityId}
                </span>
              </div>
              <span className="text-slate-400 text-[11px]">
                {new Date(log.timestamp).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

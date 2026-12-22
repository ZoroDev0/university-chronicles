'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Truck, ArrowRight, AlertCircle, Clock, CheckCircle2, MapPin } from 'lucide-react';


interface OperationsDashboardProps {
  onNavigateTab: (tab: string) => void;
}

export function OperationsDashboard({ onNavigateTab }: OperationsDashboardProps) {
  const [data, setData] = useState<any>({
    kpis: {
      totalOrders: 8,
      poolOrders: 4,
      transitOrders: 4,
      deliveredOrders: 1,
      activeRoutes: 1,
      totalRevenue: 5200,
      activeVehicles: 3,
      vehicleUtilization: 87.5,
    },
    activeRoutes: [],
    recentOrders: [],
    vehicles: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard')
      .then((res) => res.json())
      .then((d) => {
        if (d.kpis) setData(d);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const orders = data.recentOrders || [];
  const routes = data.activeRoutes || [];
  const vehicles = data.vehicles || [];
  const pooledOrders = orders.filter((o: any) => ['POOLED', 'READY_FOR_POOL'].includes(o.status));
  const activeRoutes = routes.filter((r: any) => ['IN_PROGRESS', 'READY', 'DISPATCHED'].includes(r.status));

  return (
    <div className="space-y-16 py-8">
      {/* Editorial Title Block */}
      <div className="border-b-2 border-[#0E0F18] pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-1">
            Operations Command Center
          </span>
          <h1 className="font-display font-black text-4xl sm:text-5xl text-[#0E0F18] tracking-tight">
            Operations
          </h1>
          <p className="text-base sm:text-lg text-slate-600 font-normal mt-1">
            {orders.length} active delivery orders across today's regional delivery network.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => onNavigateTab('order-pool')}
            className="px-6 py-3 bg-[#0E0F18] text-white font-extrabold text-xs uppercase tracking-wider border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.15)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-2"
          >
            <span>Consolidate Pool ({pooledOrders.length})</span>
            <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
          </button>
        </div>
      </div>

      {/* Large Typography Metrics Strip (No SaaS Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 border-b border-black/[0.08] pb-12">
        <div className="space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold block">
            Orders in Network
          </span>
          <span className="font-display font-black text-4xl sm:text-5xl text-[#0E0F18] block tracking-tight">
            {orders.length}
          </span>
          <p className="text-xs text-slate-500 font-medium">From 4 participating retail showrooms.</p>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold block">
            Active Routes
          </span>
          <span className="font-display font-black text-4xl sm:text-5xl text-[#0E0F18] block tracking-tight">
            {activeRoutes.length}
          </span>
          <p className="text-xs text-slate-500 font-medium">Sion-Panvel & Western Highway Spines.</p>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-emerald-700 font-bold block">
            Fleet Utilization
          </span>
          <span className="font-display font-black text-4xl sm:text-5xl text-emerald-700 block tracking-tight">
            87.5%
          </span>
          <p className="text-xs text-slate-500 font-medium">14 of 16 daily slots consolidated.</p>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold block">
            Retail Freight Saved
          </span>
          <span className="font-display font-black text-4xl sm:text-5xl text-[#0E0F18] block tracking-tight">
            ₹10,200
          </span>
          <p className="text-xs text-slate-500 font-medium">Saved today vs standalone tempos.</p>
        </div>
      </div>

      {/* Attention Required Strip */}
      <div className="bg-[#FAF0E6]/70 border-2 border-[#0E0F18] p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#0E0F18] uppercase tracking-wider">
          <AlertCircle className="w-4 h-4 text-amber-700" />
          <span>Operational Attention Required (2 items)</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 bg-white border border-black/[0.1] space-y-1">
            <span className="font-bold text-[#0E0F18] block">Route FR-R102: 2 Capacity Slots Open</span>
            <p className="text-slate-600">
              Afternoon run currently at 75% utilization (6/8 orders). Auto-consolidation will hold departure until 1:30 PM.
            </p>
          </div>

          <div className="p-4 bg-white border border-black/[0.1] space-y-1">
            <span className="font-bold text-[#0E0F18] block">POD Audit Pending for Stop 02 (Belapur)</span>
            <p className="text-slate-600">
              Vehicle FR-001 has arrived at Row House 4, Sector 15. Driver Sanjay Yadav unboxing Solid Teak Table.
            </p>
          </div>
        </div>
      </div>

      {/* Route Board (Large Editorial Table) */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-black/[0.08] pb-3">
          <h2 className="font-display font-extrabold text-2xl text-[#0E0F18]">
            Today's Route Board
          </h2>
          <button
            onClick={() => onNavigateTab('routes')}
            className="text-xs font-mono font-bold text-slate-600 hover:text-[#0E0F18]"
          >
            View Full Corridors Map →
          </button>
        </div>

        <div className="border-2 border-[#0E0F18] bg-white divide-y-2 divide-[#0E0F18] shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
          {routes.map((route) => (
            <div key={route.id} className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-3 space-y-1">
                <span className="text-xs font-mono font-bold text-slate-400 block">
                  {route.routeCode} · {route.departureWindow.replace(/_/g, ' ')}
                </span>
                <h3 className="font-display font-black text-xl text-[#0E0F18]">
                  {route.corridorName}
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  Driver: {route.driverName} ({route.vehicleCode})
                </p>
              </div>

              <div className="lg:col-span-3 space-y-1">
                <span className="text-xs font-mono uppercase text-slate-400 font-bold block">Capacity Load</span>
                <div className="flex items-baseline gap-2">
                  <span className="font-display font-black text-2xl text-[#0E0F18]">
                    {route.ordersCount} / 8 Orders
                  </span>
                  <span className="text-xs font-bold text-emerald-700">({route.utilizationPercentage}%)</span>
                </div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-600 h-full"
                    style={{ width: `${route.utilizationPercentage}%` }}
                  />
                </div>
              </div>

              <div className="lg:col-span-3 space-y-1">
                <span className="text-xs font-mono uppercase text-slate-400 font-bold block">Unit Economics</span>
                <div className="text-xs text-slate-700 space-y-0.5 font-mono">
                  <div>Fixed Vehicle Cost: ₹{route.fixedVehicleCost}</div>
                  <div className="text-emerald-700 font-bold">Cost / Order: ₹{Math.round(route.costPerOrder)}</div>
                </div>
              </div>

              <div className="lg:col-span-3 text-right">
                <span
                  className={`inline-block px-3 py-1 text-xs font-mono font-extrabold border ${
                    route.status === 'IN_PROGRESS'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-slate-100 text-slate-800 border-slate-300'
                  }`}
                >
                  {route.status.replace(/_/g, ' ')}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Order Pool Preview */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-black/[0.08] pb-3">
          <h2 className="font-display font-extrabold text-2xl text-[#0E0F18]">
            Order Pool (Waiting for Next Consolidation)
          </h2>
          <button
            onClick={() => onNavigateTab('order-pool')}
            className="text-xs font-mono font-bold text-emerald-800 hover:underline"
          >
            Launch Consolidation Studio →
          </button>
        </div>

        <div className="border-2 border-[#0E0F18] bg-white divide-y divide-black/[0.08]">
          {pooledOrders.slice(0, 5).map((order) => (
            <div key={order.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
              <div className="space-y-0.5">
                <span className="font-mono text-slate-400 font-bold">
                  {order.orderNumber} · {order.shopName}
                </span>
                <div className="font-bold text-sm text-[#0E0F18]">
                  {order.items.map((i) => i.name).join(', ')}
                </div>
                <div className="text-slate-500">
                  Deliver to: <strong className="text-slate-700">{order.customerName}</strong> ({order.destinationArea})
                </div>
              </div>

              <div className="flex items-center gap-4">
                <span className="font-mono text-slate-500">
                  {order.deliveryWindow === 'MORNING_9_1' ? 'Morning 9-1' : 'Afternoon 2-6'}
                </span>
                <span className="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 font-mono font-bold text-[11px] rounded">
                  {order.status.replace(/_/g, ' ')}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

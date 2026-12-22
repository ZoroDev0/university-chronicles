'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Truck,
  Package,
  Layers,
  MapPin,
  TrendingUp,
  DollarSign,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../lib/auth/session';

export function WorkingDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isBuildingRoute, setIsBuildingRoute] = useState(false);
  const [selectedPoolOrders, setSelectedPoolOrders] = useState<string[]>([]);
  const [consolidationSuccess, setConsolidationSuccess] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/dashboard');
      if (!res.ok) throw new Error('Failed to load operational dashboard data.');
      const json = await res.json();
      setData(json);
      // Pre-select pool orders for 1-click consolidation
      if (json.orderPool && json.orderPool.length > 0) {
        setSelectedPoolOrders(json.orderPool.slice(0, 3).map((o: any) => o.id));
      }
    } catch (err: any) {
      setError(err.message || 'Error connecting to database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleBuildConsolidatedRoute = async () => {
    if (selectedPoolOrders.length === 0) return;
    setIsBuildingRoute(true);
    setConsolidationSuccess(null);

    try {
      const res = await fetch('/api/routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderIds: selectedPoolOrders,
          corridor: 'Sion-Panvel Highway',
          vehicleId: 'veh_14ft_2',
          driverId: 'drv_2',
        }),
      });

      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || 'Failed to create route.');

      setConsolidationSuccess(
        `Route ${resData.route.route_code} created successfully! ${resData.route.total_orders} orders consolidated at ₹${resData.route.cost_per_order}/order.`
      );
      // Refresh dashboard state
      await fetchDashboardData();
    } catch (e: any) {
      alert(e.message || 'Failed to build route');
    } finally {
      setIsBuildingRoute(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="py-24 text-center space-y-4">
        <div className="w-10 h-10 border-4 border-[#0E0F18] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm font-mono text-slate-500 font-bold">
          Connecting to Neon PostgreSQL & Querying Real-Time Dispatch Corridor...
        </p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="p-8 max-w-xl mx-auto my-12 bg-white border-2 border-rose-600 shadow-[6px_6px_0px_rgba(225,29,72,0.15)] space-y-4 text-center">
        <AlertCircle className="w-10 h-10 text-rose-600 mx-auto" />
        <h3 className="font-display font-black text-2xl text-[#0E0F18]">
          Database Synchronization Error
        </h3>
        <p className="text-xs text-slate-600 leading-relaxed">{error}</p>
        <button
          onClick={fetchDashboardData}
          className="px-6 py-2.5 bg-[#0E0F18] text-white text-xs font-bold uppercase tracking-wider"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  const { metrics, activeRoutes, orderPool, recentActivity, deliveryPerformance } = data;

  return (
    <div className="space-y-10">
      {/* 1. WELCOME & REFRESH BAR */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b-2 border-[#0E0F18]">
        <div>
          <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400 block mb-1">
            Regional Dispatch Hub · Sion-Panvel Highway Spine
          </span>
          <h2 className="font-display font-black text-3xl sm:text-4xl text-[#0E0F18] tracking-tight">
            Good morning, {user?.name ? user.name.split(' ')[0] : 'Vikram'}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 font-normal mt-0.5">
            Here's what's happening across the FurniRoute delivery pool today.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchDashboardData}
            className="flex items-center gap-2 px-4 py-2 bg-white border-2 border-[#0E0F18] text-xs font-bold text-[#0E0F18] hover:bg-slate-50 shadow-[2px_2px_0px_rgba(14,15,24,0.1)] active:translate-x-0.5 active:translate-y-0.5 transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync Live DB</span>
          </button>
          <Link
            href="/app/order-pool"
            className="flex items-center gap-2 px-5 py-2 bg-[#0E0F18] text-white text-xs font-extrabold border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.2)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
          >
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
            <span>Open Order Pool</span>
          </Link>
        </div>
      </div>

      {consolidationSuccess && (
        <div className="p-4 bg-emerald-50 border-2 border-emerald-600 text-emerald-900 text-xs font-bold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{consolidationSuccess}</span>
          </div>
          <button onClick={() => setConsolidationSuccess(null)} className="text-emerald-700 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* 2. TOP KPI GRID (FETCHED FROM DATABASE) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: "Today's Orders", val: metrics.todayOrders, sub: 'Across 4 shops', icon: Package },
          { label: 'Active Routes', val: metrics.activeRoutes, sub: '14-ft Containers', icon: MapPin },
          { label: 'In Transit', val: metrics.ordersInTransit, sub: 'Highway Spine', icon: Truck },
          { label: 'Delivered Today', val: metrics.deliveredToday, sub: 'Digital POD verified', icon: CheckCircle2 },
          { label: 'Vehicle Utilization', val: `${metrics.vehicleUtilization}%`, sub: '7/8 Capacity units', icon: Layers, highlight: true },
          { label: "Today's Revenue", val: `₹${metrics.todayRevenue.toLocaleString()}`, sub: 'At ₹650 pilot fee', icon: DollarSign },
        ].map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div
              key={idx}
              className={`p-5 bg-white border-2 border-[#0E0F18] shadow-[4px_4px_0px_rgba(14,15,24,0.08)] space-y-2 ${
                kpi.highlight ? 'border-emerald-600 bg-emerald-50/20' : ''
              }`}
            >
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[10px] font-mono uppercase tracking-wider font-bold truncate">
                  {kpi.label}
                </span>
                <Icon className="w-3.5 h-3.5 text-[#0E0F18]" />
              </div>
              <div className="font-display font-black text-2xl sm:text-3xl text-[#0E0F18] tracking-tight">
                {kpi.val}
              </div>
              <span className="text-[11px] text-slate-500 font-medium block truncate">
                {kpi.sub}
              </span>
            </div>
          );
        })}
      </div>

      {/* 3. SECTION 1: TODAY'S OPERATIONS (ACTIVE ROUTES) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h3 className="font-display font-black text-xl text-[#0E0F18] tracking-tight">
              Section 1 — Today's Operations
            </h3>
          </div>
          <Link href="/app/routes" className="text-xs font-mono font-bold text-slate-600 hover:text-[#0E0F18] hover:underline">
            View All Routes ↗
          </Link>
        </div>

        <div className="space-y-4">
          {activeRoutes.map((rt: any) => {
            const stops = Array.isArray(rt.stops) ? rt.stops : [];
            return (
              <div
                key={rt.id}
                className="bg-white border-2 border-[#0E0F18] p-6 shadow-[6px_6px_0px_rgba(14,15,24,0.08)] space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-black/[0.08]">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <span className="px-2 py-0.5 bg-[#0E0F18] text-white text-xs font-mono font-extrabold rounded">
                        {rt.route_code || 'FR-RT-1024'}
                      </span>
                      <span className="font-display font-black text-lg text-[#0E0F18]">
                        {rt.name || 'Sion-Panvel South Express'}
                      </span>
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold uppercase rounded">
                        {rt.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-mono">
                      Corridor: {rt.corridor} · Departed Turbhe Hub at 09:30 AM
                    </p>
                  </div>

                  <div className="flex items-center gap-6 font-mono text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px]">VEHICLE</span>
                      <span className="font-bold text-[#0E0F18]">{rt.vehicle_plate || 'MH-43-BP-8812'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">DRIVER</span>
                      <span className="font-bold text-[#0E0F18]">{rt.driver_name || 'Sanjay Yadav'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">CAPACITY</span>
                      <span className="font-bold text-emerald-700">{rt.total_orders || 7} / 8 Orders</span>
                    </div>
                  </div>
                </div>

                {/* Progress Bar & Sequence */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-bold text-slate-600">Route Execution Progress:</span>
                    <span className="font-black text-[#0E0F18]">72% Completed (Stop 2 of 4)</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 border border-[#0E0F18] rounded-full overflow-hidden p-0.5">
                    <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: '72%' }} />
                  </div>
                </div>

                {/* Schematic Route Progression */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2">
                  {[
                    { stop: 1, loc: 'Kharghar', eta: '10:15 AM', status: 'Delivered', done: true },
                    { stop: 2, loc: 'Belapur', eta: '11:00 AM', status: 'In Transit', current: true },
                    { stop: 3, loc: 'Nerul', eta: '11:45 AM', status: 'Pending' },
                    { stop: 4, loc: 'Seawoods', eta: '12:30 PM', status: 'Pending' },
                  ].map((s) => (
                    <div
                      key={s.stop}
                      className={`p-3 border rounded text-xs space-y-1 ${
                        s.done
                          ? 'border-emerald-300 bg-emerald-50/60'
                          : s.current
                          ? 'border-[#0E0F18] bg-white ring-2 ring-[#0E0F18]'
                          : 'border-black/[0.08] bg-slate-50/50 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span>Stop {s.stop} · {s.loc}</span>
                        {s.done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                        {s.current && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 flex justify-between">
                        <span>ETA: {s.eta}</span>
                        <span className="font-bold">{s.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. SECTION 2: ORDER POOL WAITING FOR CONSOLIDATION */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-black text-xl text-[#0E0F18] tracking-tight">
              Section 2 — Order Pool & Smart Consolidation
            </h3>
            <p className="text-xs text-slate-500">
              Compatible orders ready for grouping into the next scheduled 14-ft delivery run.
            </p>
          </div>

          <button
            onClick={handleBuildConsolidatedRoute}
            disabled={isBuildingRoute || selectedPoolOrders.length === 0}
            className="flex items-center gap-2 px-6 py-3 bg-[#0E0F18] text-white text-xs font-black uppercase tracking-wider border-2 border-[#0E0F18] shadow-[4px_4px_0px_rgba(14,15,24,0.15)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 transition-all disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>
              {isBuildingRoute
                ? 'Building 14-ft Route...'
                : `Build Route (${selectedPoolOrders.length} Orders)`}
            </span>
          </button>
        </div>

        <div className="bg-white border-2 border-[#0E0F18] shadow-[6px_6px_0px_rgba(14,15,24,0.08)] overflow-x-auto">
          <table className="w-full text-left text-xs font-sans">
            <thead className="bg-[#FAF9F5] border-b-2 border-[#0E0F18] font-mono uppercase text-[11px] font-bold text-slate-600">
              <tr>
                <th className="p-4 w-10">Select</th>
                <th className="p-4">Tracking Code</th>
                <th className="p-4">Retail Shop</th>
                <th className="p-4">Customer & Destination</th>
                <th className="p-4">Delivery Window</th>
                <th className="p-4">Size & Units</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Shop Savings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.08]">
              {orderPool.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400 font-mono">
                    All submitted orders are currently assigned to active routes.
                  </td>
                </tr>
              ) : (
                orderPool.map((ord: any) => {
                  const isSelected = selectedPoolOrders.includes(ord.id);
                  return (
                    <tr
                      key={ord.id}
                      onClick={() => {
                        setSelectedPoolOrders((prev) =>
                          isSelected ? prev.filter((id) => id !== ord.id) : [...prev, ord.id]
                        );
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-emerald-50/50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="p-4">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          className="rounded border-slate-300 text-[#0E0F18] focus:ring-[#0E0F18]"
                        />
                      </td>
                      <td className="p-4 font-mono font-bold text-[#0E0F18]">
                        {ord.tracking_code}
                      </td>
                      <td className="p-4 font-medium text-slate-700">
                        {ord.shop_name}
                      </td>
                      <td className="p-4">
                        <span className="font-bold text-[#0E0F18] block">{ord.customer_name}</span>
                        <span className="text-slate-500 text-[11px] block">{ord.destination_zone}</span>
                      </td>
                      <td className="p-4 font-mono text-[11px] text-slate-600">
                        {ord.delivery_window === 'MORNING_9_1' ? 'Morning (9 AM - 1 PM)' : 'Afternoon (2 PM - 6 PM)'}
                      </td>
                      <td className="p-4 font-mono">
                        <span className="px-2 py-0.5 bg-slate-100 border border-black/[0.1] rounded font-bold">
                          {ord.total_units} Unit (Medium)
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-mono font-bold rounded">
                          {ord.status}
                        </span>
                      </td>
                      <td className="p-4 text-right font-mono font-bold text-emerald-700">
                        +₹{ord.shop_savings || 550}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. SECTIONS 4 & 5: VEHICLE UTILIZATION & PERFORMANCE METRICS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Vehicle Economics Visual */}
        <div className="lg:col-span-7 bg-white border-2 border-[#0E0F18] p-8 shadow-[6px_6px_0px_rgba(14,15,24,0.08)] space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-black/[0.08]">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400 block">
                FurniRoute Core Economics
              </span>
              <h4 className="font-display font-black text-2xl text-[#0E0F18]">
                Vehicle Utilization & Cost Curve
              </h4>
            </div>
            <span className="text-xs font-mono font-black text-emerald-800 bg-emerald-50 px-2.5 py-1 border border-emerald-300">
              ₹3,200 Fixed Daily Cost
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
            By pooling up to 8 medium orders into a single 14-ft container route along the Sion-Panvel Highway spine,
            delivery cost collapses from ₹1,600 (solo tempo) down to ₹400/order at 100% capacity utilization.
          </p>

          {/* 8-Box Staging Pool Visual */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="font-bold text-[#0E0F18]">14-ft Container Cargo Staging:</span>
              <span className="font-extrabold text-emerald-700">7 / 8 Orders Active (87.5%)</span>
            </div>

            <div className="grid grid-cols-8 gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((slot) => {
                const filled = slot <= 7;
                return (
                  <div
                    key={slot}
                    className={`h-14 border-2 flex flex-col items-center justify-center font-mono transition-all ${
                      filled
                        ? 'border-emerald-600 bg-emerald-500 text-[#0E0F18] font-black'
                        : 'border-dashed border-slate-300 bg-slate-50 text-slate-400 font-normal'
                    }`}
                  >
                    <span className="text-xs">{filled ? '✓' : slot}</span>
                    <span className="text-[9px] uppercase">{filled ? 'Slot' : 'Open'}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-black/[0.08] text-center font-mono">
            <div className="p-3 bg-[#FAF9F5] border border-black/[0.1]">
              <span className="text-[10px] text-slate-400 block uppercase">Solo Tempo Cost</span>
              <span className="text-lg font-black text-rose-600 line-through">₹1,600</span>
            </div>
            <div className="p-3 bg-[#FAF9F5] border border-black/[0.1]">
              <span className="text-[10px] text-slate-400 block uppercase">Current Pooled Cost</span>
              <span className="text-lg font-black text-[#0E0F18]">₹457</span>
            </div>
            <div className="p-3 bg-emerald-50 border border-emerald-300">
              <span className="text-[10px] text-emerald-800 block uppercase font-bold">Optimal Cost (8/8)</span>
              <span className="text-lg font-black text-emerald-800">₹400 / order</span>
            </div>
          </div>
        </div>

        {/* Delivery Performance & SLAs */}
        <div className="lg:col-span-5 bg-white border-2 border-[#0E0F18] p-8 shadow-[6px_6px_0px_rgba(14,15,24,0.08)] space-y-6">
          <div className="pb-4 border-b border-black/[0.08]">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400 block">
              Pilot Quality Metrics
            </span>
            <h4 className="font-display font-black text-2xl text-[#0E0F18]">
              Delivery Performance
            </h4>
          </div>

          <div className="space-y-4 font-mono">
            <div>
              <div className="flex justify-between text-xs mb-1.5 font-bold">
                <span>Delivery Success Rate</span>
                <span className="text-emerald-700">{deliveryPerformance.successRate}%</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${deliveryPerformance.successRate}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5 font-bold">
                <span>On-Time Arrival (SLA)</span>
                <span className="text-emerald-700">{deliveryPerformance.onTimeRate}%</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${deliveryPerformance.onTimeRate}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5 font-bold">
                <span>Digital POD Completed</span>
                <span className="text-emerald-700">{deliveryPerformance.podCompletionRate}%</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${deliveryPerformance.podCompletionRate}%` }} />
              </div>
            </div>
          </div>

          <div className="p-4 bg-[#FAF9F5] border border-black/[0.1] text-xs space-y-1">
            <span className="font-bold text-[#0E0F18] block">Proof of Delivery Standard</span>
            <p className="text-slate-500 leading-relaxed text-[11px]">
              Every delivery requires unboxed room placement verification with living-room photo and touchscreen signature before job completion.
            </p>
          </div>
        </div>
      </div>

      {/* 6. SECTION 6: RECENT AUDIT ACTIVITY FEED */}
      <section className="bg-white border-2 border-[#0E0F18] p-8 shadow-[6px_6px_0px_rgba(14,15,24,0.08)] space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-black/[0.08]">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400 block">
              Immutable System Telemetry
            </span>
            <h4 className="font-display font-black text-2xl text-[#0E0F18]">
              Recent Operational Activity
            </h4>
          </div>
          <span className="text-xs font-mono text-slate-400">Database Audit Stream</span>
        </div>

        <div className="divide-y divide-black/[0.08]">
          {recentActivity && recentActivity.length > 0 ? (
            recentActivity.map((log: any) => (
              <div key={log.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-3">
                  <span className="px-2 py-0.5 bg-[#FAF9F5] border border-black/[0.15] font-mono font-bold text-[10px] rounded">
                    {log.action}
                  </span>
                  <span className="font-bold text-[#0E0F18]">{log.actor_name}</span>
                  <span className="text-slate-500">
                    performed {log.action.toLowerCase().replace(/_/g, ' ')} on {log.entity} ({log.entity_id})
                  </span>
                </div>
                <span className="text-slate-400 font-mono text-[11px]">
                  {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-400 py-4 text-center">No audit logs recorded yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}

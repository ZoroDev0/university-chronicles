'use client';

import React, { useState } from 'react';
import { useFurniRoute } from '../context/FurniRouteContext';
import { CustomerValueCallout } from './CustomerValueCallout';
import { SmartConsolidationModal } from './SmartConsolidationModal';
import { formatCurrency } from '../lib/utils';
import { getStandardScenarios } from '../lib/calculations';
import {
  Package,
  Layers,
  Route as RouteIcon,
  Truck,
  CheckCircle2,
  TrendingDown,
  Percent,
  PiggyBank,
  ArrowRight,
  Sparkles,
  MapPin,
} from 'lucide-react';

interface DashboardViewProps {
  onNavigateTab: (tab: string) => void;
}

export function DashboardView({ onNavigateTab }: DashboardViewProps) {
  const {
    orders,
    routes,
    dashboardMetrics,
    activeConsolidationSuggestions,
    shopPrice,
  } = useFurniRoute();

  const [isConsolidationModalOpen, setIsConsolidationModalOpen] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(0);

  const scenarios = getStandardScenarios(shopPrice);
  const topSuggestion = activeConsolidationSuggestions[0];

  return (
    <div className="space-y-6">
      <CustomerValueCallout
        headline="Shared Route Economics: Slashing Solo Delivery Costs by up to 73%"
        subtext="Traditional furniture shops pay ₹1,500+ for dedicated on-demand tempos. By pooling 8 nearby orders into a single 14-foot vehicle (daily operating cost: ₹3,200), FurniRoute brings the delivery cost down to just ₹400/order while providing guaranteed delivery windows and professional digital proof-of-delivery."
        metric="₹400 / order"
        badge="CORE BUSINESS VALUE"
        variant="emerald"
      />

      {topSuggestion && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 border border-emerald-500/40 p-5 shadow-xl">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  SMART CONSOLIDATION ENGINE DETECTED AN OPPORTUNITY
                </span>
              </div>
              <h3 className="text-lg font-bold text-white tracking-tight">
                {topSuggestion.recommendedOrders.length} Nearby Orders Compatible for{' '}
                <span className="text-emerald-400">{topSuggestion.corridor}</span> ({topSuggestion.window})
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {topSuggestion.rationale} Vehicle capacity: {topSuggestion.totalUnits} / 8 units ({topSuggestion.utilizationRate}% utilization) → Estimated operating cost:{' '}
                <span className="font-semibold text-emerald-300">
                  ₹{topSuggestion.costPerOrder.toFixed(2)}/order
                </span>
                .
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={() => {
                  setSelectedSuggestionIndex(0);
                  setIsConsolidationModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm shadow-lg shadow-emerald-500/25 transition-all transform active:scale-95"
              >
                <Sparkles className="w-4 h-4 text-slate-950" />
                <span>Review & Consolidate</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Primary KPI Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Orders Today</span>
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {dashboardMetrics.ordersToday}
            </span>
            <span className="text-xs text-slate-500">requests</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Across 5 participating furniture shops in Navi Mumbai
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Orders Consolidated</span>
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
              {dashboardMetrics.consolidatedOrders}
            </span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
              ({dashboardMetrics.consolidationRate}%)
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Pooled into shared multi-stop delivery routes
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Routes / Trucks</span>
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
              <RouteIcon className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {dashboardMetrics.activeRoutes}
            </span>
            <span className="text-xs text-slate-500">
              / {dashboardMetrics.vehicles} Vehicles (Cap: 8)
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Avg Utilization: <span className="font-semibold text-indigo-600 dark:text-indigo-400">{dashboardMetrics.averageUtilization}%</span>
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Delivered Orders</span>
            <div className="p-2 rounded-lg bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {dashboardMetrics.deliveredCount}
            </span>
            <span className="text-xs text-slate-500">
              with digital POD verified
            </span>
          </div>
          <p className="mt-1 text-[11px] text-teal-600 dark:text-teal-400 font-semibold">
            100% on-time delivery window
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Average Cost / Order</span>
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
              ₹{dashboardMetrics.averageCostPerOrder}
            </span>
            <span className="text-xs text-slate-400 line-through">₹1,500</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Fixed ₹3,200 daily truck cost divided by consolidated orders
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Capacity Utilization</span>
            <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-purple-600 dark:text-purple-400">
              {dashboardMetrics.averageUtilization}%
            </span>
            <span className="text-xs text-slate-500">fleet average</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Target: ≥75% (6+ medium orders per truck)
          </p>
        </div>

        <div className="col-span-2 bg-gradient-to-br from-emerald-900 to-slate-900 text-white rounded-xl p-4 border border-emerald-500/30 shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Total Shop Delivery Savings
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-3xl font-black text-white">
                  {formatCurrency(dashboardMetrics.estimatedSavings)}
                </span>
                <span className="text-xs text-emerald-300 font-semibold">saved today</span>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
              <PiggyBank className="w-6 h-6" />
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-300">
            Compared to shops paying ₹1,500 for standalone tempos. Each consolidated order saves ₹850 directly for local merchants.
          </p>
        </div>
      </div>

      {/* Utilization & Cost Curve Benchmark Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Vehicle Utilization & Cost Dynamics (14-ft Truck @ ₹3,200/Day)
              </h3>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                Core Formula
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Unit economics scale dramatically with density. At full 8-order utilization, cost drops to ₹400/order.
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('analytics')}
            className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 self-start sm:self-auto"
          >
            Open Interactive Unit Economics Studio
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold">
                <th className="py-2.5 px-3">Orders / Route</th>
                <th className="py-2.5 px-3">Capacity Utilization</th>
                <th className="py-2.5 px-3">Operational Cost / Order</th>
                <th className="py-2.5 px-3">Shop Price</th>
                <th className="py-2.5 px-3">Shop Savings vs Solo (₹1,500)</th>
                <th className="py-2.5 px-3">FurniRoute Contribution Margin</th>
                <th className="py-2.5 px-3">Daily Route Net Profit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {scenarios.map((sc) => {
                const isFull = sc.orders === 8;
                return (
                  <tr
                    key={sc.orders}
                    className={`transition-colors ${
                      isFull
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 font-semibold'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {sc.orders} Orders
                        </span>
                        {isFull && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-600 text-white font-bold">
                            OPTIMAL
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${
                              sc.utilizationRate >= 75 ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${sc.utilizationRate}%` }}
                          />
                        </div>
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {sc.utilizationRate}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-slate-900 dark:text-white font-bold">
                        ₹{sc.costPerOrder.toFixed(2)}
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        (₹3,200 ÷ {sc.orders})
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                      ₹{shopPrice}
                    </td>
                    <td className="py-3 px-3 font-semibold text-emerald-600 dark:text-emerald-400">
                      ₹{sc.savingPerOrder} / order{' '}
                      <span className="text-[10px] font-normal text-slate-400 block">
                        (Total ₹{sc.totalSavedByShops} saved)
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`font-bold ${
                          sc.platformMarginPerOrder >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {sc.platformMarginPerOrder >= 0 ? '+' : ''}₹{sc.platformMarginPerOrder}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`font-bold ${
                          sc.platformDailyNetProfit >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {sc.platformDailyNetProfit >= 0 ? '+' : ''}₹{sc.platformDailyNetProfit}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Two Column Layout: Active Routes & Order Pool Quick View */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-indigo-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Active Routes</h3>
              </div>
              <button
                onClick={() => onNavigateTab('routes')}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                View Route Planning
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3">
              {routes.map((route) => (
                <div
                  key={route.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400/50 bg-slate-50/50 dark:bg-slate-800/30 transition"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                        {route.id}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          route.status === 'Dispatched'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                            : route.status === 'Completed'
                            ? 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300'
                            : 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300'
                        }`}
                      >
                        {route.status}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      ₹{route.costPerOrder.toFixed(2)} / order
                    </span>
                  </div>

                  <div className="mt-2 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {route.areas.join(' → ')}
                    </span>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      Driver: <strong className="text-slate-700 dark:text-slate-200">{route.driverName}</strong> ({route.vehicleId})
                    </span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">
                      Capacity: {route.usedCapacityUnits} / {route.totalCapacityUnits} ({route.utilizationRate}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Operating rule: 14-ft container truck holds up to 8 medium furniture orders.</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">Daily Truck Cost: ₹3,200</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-emerald-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Order Pool Summary</h3>
              </div>
              <button
                onClick={() => onNavigateTab('orders')}
                className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
              >
                Go to Order Pool
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2">
              {orders.slice(0, 5).map((order) => (
                <div
                  key={order.id}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/30 transition text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">{order.id}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {order.orderSize}
                      </span>
                      <span className="font-medium text-slate-500">· {order.shopName}</span>
                    </div>
                    <p className="text-slate-500 text-[11px]">
                      {order.itemDescription} → <strong className="text-slate-700 dark:text-slate-200">{order.area}</strong>
                    </p>
                  </div>

                  <div className="text-right">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        order.status === 'Delivered'
                          ? 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300'
                          : order.status === 'Out for Delivery'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                          : order.status === 'Consolidated' || order.status === 'Assigned'
                          ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                      }`}
                    >
                      {order.status}
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-1">
                      {order.preferredWindow.split(' ')[0]}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              Showing 5 of {orders.length} orders in system
            </span>
            <button
              onClick={() => onNavigateTab('shop')}
              className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              + Book Delivery for Shop
            </button>
          </div>
        </div>
      </div>

      {isConsolidationModalOpen && topSuggestion && (
        <SmartConsolidationModal
          isOpen={isConsolidationModalOpen}
          onClose={() => setIsConsolidationModalOpen(false)}
          suggestion={activeConsolidationSuggestions[selectedSuggestionIndex] || topSuggestion}
          onSuccess={() => {
            setIsConsolidationModalOpen(false);
            onNavigateTab('routes');
          }}
        />
      )}
    </div>
  );
}


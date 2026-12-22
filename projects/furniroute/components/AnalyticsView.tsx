'use client';

import React, { useState } from 'react';
import { useFurniRoute } from '../context/FurniRouteContext';
import { CustomerValueCallout } from './CustomerValueCallout';
import { formatCurrency } from '../lib/utils';
import { VEHICLE_CONFIG, calculateCostPerOrder, calculateUtilization } from '../lib/calculations';
import {
  Scale,
  Sliders,
} from 'lucide-react';

export function AnalyticsView() {
  const { dashboardMetrics, shopPrice, setShopPrice } = useFurniRoute();

  const [simulatedOrders, setSimulatedOrders] = useState<number>(6);

  const simCostPerOrder = calculateCostPerOrder(simulatedOrders);
  const simUtilization = calculateUtilization(simulatedOrders);
  const simShopSavings = simulatedOrders * (VEHICLE_CONFIG.TRADITIONAL_SOLO_COST - shopPrice);
  const simPlatformNet = Number((simulatedOrders * shopPrice - VEHICLE_CONFIG.DAILY_COST).toFixed(2));

  const tradCost6 = 6 * VEHICLE_CONFIG.TRADITIONAL_SOLO_COST;
  const furniCost6 = VEHICLE_CONFIG.DAILY_COST;
  const savings6 = tradCost6 - furniCost6;

  return (
    <div className="space-y-6">
      <CustomerValueCallout
        headline="Unit Economics & Strategic Financial Impact: The Multi-Stop Multiplier"
        subtext="Traditional logistics treats every delivery as an independent point-to-point journey. FurniRoute leverages route density: with a fixed truck cost of ₹3,200, each additional consolidated order exponentially lowers the per-order freight cost from ₹1,600 down to ₹400, unlocking massive savings for local merchants and sustainable platform margins."
        metric="₹400 / order at 100%"
        badge="UNIT ECONOMICS"
        variant="emerald"
      />

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Scale className="w-5 h-5 text-indigo-500" />
          <h3 className="text-lg font-black text-slate-900 dark:text-white">
            Traditional Solo Delivery Model vs. FurniRoute Shared Delivery Pool
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-5 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-rose-700 dark:text-rose-400">
                Current Industry Standard
              </span>
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-rose-200 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200">
                Fragmented & Wasteful
              </span>
            </div>

            <h4 className="text-xl font-bold text-slate-900 dark:text-white">
              6 Separate Delivery Orders
            </h4>

            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li className="flex items-center justify-between">
                <span>Vehicles Required:</span>
                <strong className="text-rose-600 dark:text-rose-400 font-extrabold">6 Individual Tempos</strong>
              </li>
              <li className="flex items-center justify-between">
                <span>Average Freight / Order:</span>
                <strong className="text-rose-600 dark:text-rose-400 font-extrabold">₹1,500</strong>
              </li>
              <li className="flex items-center justify-between">
                <span>Total Shop Expenditure:</span>
                <strong className="text-rose-600 dark:text-rose-400 font-extrabold">{formatCurrency(tradCost6)}</strong>
              </li>
              <li className="flex items-center justify-between">
                <span>Empty Backhaul Deadhead:</span>
                <strong className="text-slate-700 dark:text-slate-200">100% (Return trips empty)</strong>
              </li>
              <li className="flex items-center justify-between">
                <span>Digital POD / Tracking:</span>
                <strong className="text-slate-700 dark:text-slate-200">Manual / Paper / Absent</strong>
              </li>
            </ul>

            <div className="p-3 bg-white/80 dark:bg-slate-900/80 rounded-xl text-center border border-rose-200 dark:border-rose-900">
              <span className="text-[11px] text-slate-500 uppercase font-bold block">Total Logistics Cost</span>
              <span className="text-2xl font-black text-rose-600 dark:text-rose-400">{formatCurrency(tradCost6)}</span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-500/40 space-y-4 shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                FurniRoute Shared Pool
              </span>
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-200 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200">
                Consolidated Milk-Run
              </span>
            </div>

            <h4 className="text-xl font-bold text-slate-900 dark:text-white">
              1 Shared 14-ft Vehicle Run
            </h4>

            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li className="flex items-center justify-between">
                <span>Vehicles Required:</span>
                <strong className="text-emerald-600 dark:text-emerald-400 font-extrabold">1 Single 14-ft Truck</strong>
              </li>
              <li className="flex items-center justify-between">
                <span>Capacity Utilization:</span>
                <strong className="text-emerald-600 dark:text-emerald-400 font-extrabold">75% (6 / 8 Orders)</strong>
              </li>
              <li className="flex items-center justify-between">
                <span>True Operational Cost / Order:</span>
                <strong className="text-emerald-600 dark:text-emerald-400 font-extrabold">₹533.33 (₹3,200 ÷ 6)</strong>
              </li>
              <li className="flex items-center justify-between">
                <span>Total Route Operating Cost:</span>
                <strong className="text-emerald-600 dark:text-emerald-400 font-extrabold">{formatCurrency(furniCost6)}</strong>
              </li>
              <li className="flex items-center justify-between">
                <span>Digital POD & Customer SMS:</span>
                <strong className="text-slate-700 dark:text-slate-200">100% Automated</strong>
              </li>
            </ul>

            <div className="p-3 bg-white/80 dark:bg-slate-900/80 rounded-xl text-center border border-emerald-500/30">
              <span className="text-[11px] text-slate-500 uppercase font-bold block">Net Ecosystem Savings</span>
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                +{formatCurrency(savings6)} ({Math.round((savings6 / tradCost6) * 100)}% Saved)
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Sliders className="w-5 h-5 text-indigo-500" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Interactive Capacity & Financial Simulator
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Drag the slider to test unit economics at different vehicle utilization levels (1 to 8 orders)
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500">Shop Fee:</span>
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
              <span className="text-xs font-bold text-slate-900 dark:text-white">₹</span>
              <input
                type="number"
                min="400"
                max="1200"
                step="50"
                value={shopPrice}
                onChange={(e) => setShopPrice(Number(e.target.value) || 650)}
                className="w-16 bg-transparent text-xs font-bold text-slate-900 dark:text-white focus:outline-none pl-1"
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-center text-xs font-bold">
            <span className="text-slate-600 dark:text-slate-400">Consolidated Orders per Truck:</span>
            <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">
              {simulatedOrders} / 8 Medium Orders ({simUtilization}%)
            </span>
          </div>

          <input
            type="range"
            min={1}
            max={8}
            step={1}
            value={simulatedOrders}
            onChange={(e) => setSimulatedOrders(Number(e.target.value))}
            className="w-full h-3 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
          />

          <div className="flex justify-between text-[11px] text-slate-400 font-medium">
            <span>1 Order (₹3,200)</span>
            <span>2 Orders (₹1,600)</span>
            <span>4 Orders (₹800)</span>
            <span>6 Orders (₹533)</span>
            <span className="text-emerald-500 font-bold">8 Orders (₹400 Optimal)</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-center">
            <span className="text-xs text-slate-500 font-medium block">Vehicle Operating Cost</span>
            <span className="text-2xl font-black text-slate-900 dark:text-white mt-1 block">
              ₹{simCostPerOrder.toFixed(2)}
            </span>
            <span className="text-[10px] text-slate-400">per order (₹3,200 ÷ {simulatedOrders})</span>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-center">
            <span className="text-xs text-slate-500 font-medium block">Truck Capacity Utilized</span>
            <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1 block">
              {simUtilization}%
            </span>
            <span className="text-[10px] text-slate-400">
              {simulatedOrders >= 6 ? 'Highly profitable' : 'Low density alert'}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-center">
            <span className="text-xs text-slate-500 font-medium block">Total Saved by Retailers</span>
            <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 block">
              {formatCurrency(simShopSavings)}
            </span>
            <span className="text-[10px] text-slate-400">vs solo tempos</span>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-center">
            <span className="text-xs text-slate-500 font-medium block">Daily Route Net Margin</span>
            <span
              className={`text-2xl font-black mt-1 block ${
                simPlatformNet >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {simPlatformNet >= 0 ? '+' : ''}{formatCurrency(simPlatformNet)}
            </span>
            <span className="text-[10px] text-slate-400">Revenue minus ₹3,200</span>
          </div>
        </div>
      </div>
    </div>
  );
}


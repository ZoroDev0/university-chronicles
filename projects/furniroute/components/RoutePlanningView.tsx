'use client';

import React, { useState } from 'react';
import { useFurniRoute } from '../context/FurniRouteContext';
import { CustomerValueCallout } from './CustomerValueCallout';
import {
  Truck,
  CheckCircle,
  Play,
  ArrowRight,
} from 'lucide-react';

interface RoutePlanningViewProps {
  onNavigateTab: (tab: string) => void;
}

export function RoutePlanningView({ onNavigateTab }: RoutePlanningViewProps) {
  const { routes, orders, dispatchRoute, completeRoute } = useFurniRoute();
  const [selectedRouteId, setSelectedRouteId] = useState<string>(routes[0]?.id || 'FR-R101');

  const selectedRoute = routes.find((r) => r.id === selectedRouteId) || routes[0];

  if (!selectedRoute) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-400">No active routes available yet. Go to Order Pool to consolidate orders.</p>
        <button
          onClick={() => onNavigateTab('orders')}
          className="mt-4 px-4 py-2 bg-emerald-500 text-slate-950 font-bold rounded-xl text-xs"
        >
          Go to Order Pool
        </button>
      </div>
    );
  }

  const routeOrders = orders.filter((o) => selectedRoute.orderIds.includes(o.id));
  const stopAreas = Array.from(new Set(routeOrders.map((o) => o.area)));

  return (
    <div className="space-y-6">
      <CustomerValueCallout
        headline="Route Planning & Density Optimization: Maximum Utilization, Zero Waste"
        subtext="Traditional logistics routes suffer from empty backhauls and single-destination tempo deadheading. FurniRoute constructs high-density sequential milk runs (Depot → Corridor Stops → Return), keeping vehicle utilization above 75% and delivering multiple orders on a predictable schedule."
        metric={`₹${selectedRoute.costPerOrder.toFixed(2)} / order`}
        badge="OPERATIONAL EXCELLENCE"
        variant="emerald"
      />

      <div className="flex items-center gap-3 overflow-x-auto pb-1">
        {routes.map((route) => (
          <button
            key={route.id}
            onClick={() => setSelectedRouteId(route.id)}
            className={`p-3 rounded-xl border text-left min-w-[200px] transition ${
              selectedRouteId === route.id
                ? 'bg-slate-900 text-white dark:bg-emerald-950/40 border-emerald-500 shadow-md ring-1 ring-emerald-500/40'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-400'
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold">{route.id}</span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  route.status === 'Dispatched'
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    : route.status === 'Completed'
                    ? 'bg-teal-500/20 text-teal-400 border border-teal-500/30'
                    : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                }`}
              >
                {route.status}
              </span>
            </div>
            <div className="mt-2 text-[11px] font-medium opacity-90 truncate">
              {route.areas.join(' → ')}
            </div>
            <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
              <span>{route.orderIds.length} orders</span>
              <span className="font-bold text-emerald-400">{route.utilizationRate}% Util</span>
            </div>
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-slate-900 dark:text-white">
                Route #{selectedRoute.id} Dispatch Card
              </h2>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                  selectedRoute.status === 'Dispatched'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                    : selectedRoute.status === 'Completed'
                    ? 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300'
                    : 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300'
                }`}
              >
                {selectedRoute.status}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Corridor: <strong className="text-slate-700 dark:text-slate-300">{selectedRoute.corridor}</strong> · Window: <strong className="text-slate-700 dark:text-slate-300">{selectedRoute.window}</strong> · Vehicle: <strong className="text-slate-700 dark:text-slate-300">{selectedRoute.vehicleId}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {selectedRoute.status === 'Consolidated' && (
              <button
                onClick={() => dispatchRoute(selectedRoute.id)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md transition active:scale-95"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Dispatch to Driver</span>
              </button>
            )}

            {selectedRoute.status === 'Dispatched' && (
              <button
                onClick={() => completeRoute(selectedRoute.id)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold bg-teal-600 hover:bg-teal-500 text-white shadow-md transition active:scale-95"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Mark Route Completed</span>
              </button>
            )}

            <button
              onClick={() => onNavigateTab('driver')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition"
            >
              <span>Open Driver View</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Stops</span>
            <span className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5 block">
              {stopAreas.length + 2} stops
            </span>
            <span className="text-[10px] text-slate-500">Incl. Hub Depot</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Orders</span>
            <span className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5 block">
              {routeOrders.length} orders
            </span>
            <span className="text-[10px] text-slate-500">From 5 shops</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Vehicle Capacity</span>
            <span className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5 block">
              {selectedRoute.usedCapacityUnits} / {selectedRoute.totalCapacityUnits}
            </span>
            <span className="text-[10px] text-slate-500">Medium units</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Capacity Utilization</span>
            <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
              {selectedRoute.utilizationRate}%
            </span>
            <span className="text-[10px] text-emerald-500 font-semibold">High efficiency</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Fixed Vehicle Cost</span>
            <span className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5 block">
              ₹{selectedRoute.dailyVehicleCost}
            </span>
            <span className="text-[10px] text-slate-500">Daily fixed rate</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Est. Cost / Order</span>
            <span className="text-base font-extrabold text-indigo-600 dark:text-indigo-400 mt-0.5 block">
              ₹{selectedRoute.costPerOrder.toFixed(2)}
            </span>
            <span className="text-[10px] text-slate-400 line-through">₹1,500 solo</span>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-indigo-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Route Stop Sequence & Timeline Visualization
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            Optimized along Sion-Panvel corridor to eliminate backtracking
          </span>
        </div>

        <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-emerald-500 via-indigo-500 to-teal-500">
          <div className="relative">
            <div className="absolute -left-6 sm:-left-8 top-1.5 w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold ring-4 ring-white dark:ring-slate-900">
              0
            </div>
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div>
                <span className="text-xs font-black text-slate-900 dark:text-white">
                  CENTRAL CONSOLIDATION HUB (Turbhe MIDC Depot)
                </span>
                <p className="text-[11px] text-slate-500">
                  Consolidated staging area. {routeOrders.length} orders loaded onto Vehicle {selectedRoute.vehicleId}.
                </p>
              </div>
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Departure: 09:30 AM
              </span>
            </div>
          </div>

          {routeOrders.map((order, index) => {
            const isDelivered = order.status === 'Delivered';
            const isOut = order.status === 'Out for Delivery';

            return (
              <div key={order.id} className="relative">
                <div
                  className={`absolute -left-6 sm:-left-8 top-1.5 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ring-4 ring-white dark:ring-slate-900 ${
                    isDelivered
                      ? 'bg-teal-500 text-white'
                      : isOut
                      ? 'bg-amber-500 text-slate-950 font-black'
                      : 'bg-indigo-600 text-white'
                  }`}
                >
                  {index + 1}
                </div>

                <div
                  className={`p-4 rounded-xl border transition ${
                    isDelivered
                      ? 'bg-teal-50/50 dark:bg-teal-950/20 border-teal-500/40'
                      : isOut
                      ? 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-500/50'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-slate-900 dark:text-white">
                          Stop #{index + 1}: {order.id}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {order.orderSize}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.2 rounded-full ${
                            isDelivered
                              ? 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300'
                              : isOut
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                              : 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300'
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {order.customerName} · <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{order.area}</span>
                      </h4>
                      <p className="text-xs text-slate-500">{order.deliveryAddress}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 italic">
                        📦 {order.itemDescription} ({order.shopName})
                      </p>
                    </div>

                    <div className="sm:text-right shrink-0">
                      <span className="text-xs text-slate-500 block">
                        Customer Window: <strong className="text-slate-700 dark:text-slate-300">{order.preferredWindow.split(' ')[0]}</strong>
                      </span>
                      {order.deliveredAt ? (
                        <span className="text-xs font-bold text-teal-600 dark:text-teal-400 block mt-1">
                          ✓ Delivered at {order.deliveredAt}
                        </span>
                      ) : (
                        <span className="text-xs text-amber-600 dark:text-amber-400 font-medium block mt-1">
                          Estimated ETA: ~{10 + index}:15 AM
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          <div className="relative">
            <div className="absolute -left-6 sm:-left-8 top-1.5 w-6 h-6 rounded-full bg-slate-700 text-white flex items-center justify-center text-xs font-bold ring-4 ring-white dark:ring-slate-900">
              {routeOrders.length + 1}
            </div>
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div>
                <span className="text-xs font-black text-slate-900 dark:text-white">
                  RETURN TO DEPOT (Turbhe Logistics Yard)
                </span>
                <p className="text-[11px] text-slate-500">
                  Vehicle inspection, POD consolidation, prep for afternoon shift run.
                </p>
              </div>
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Est. Completion: 01:00 PM
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


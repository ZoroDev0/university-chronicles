'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Truck, MapPin, Clock, ArrowRight, CheckCircle2, User, Compass } from 'lucide-react';

import { Route } from '../../lib/db/schema';

export function RoutesView() {
  const [routes, setRoutes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRouteId, setSelectedRouteId] = useState<string>('');

  useEffect(() => {
    fetch('/api/routes')
      .then((res) => res.json())
      .then((data) => {
        if (data.routes && data.routes.length > 0) {
          setRoutes(data.routes);
          setSelectedRouteId(data.routes[0].id);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const activeRoute = routes.find((r) => r.id === selectedRouteId) || routes[0];

  return (
    <div className="space-y-12 py-8">
      {/* Header */}
      <div className="border-b-2 border-[#0E0F18] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-1">
            Dispatch Planning & Routing
          </span>
          <h1 className="font-display font-black text-4xl sm:text-5xl text-[#0E0F18] tracking-tight">
            Routes & Corridors
          </h1>
          <p className="text-base sm:text-lg text-slate-600 font-normal mt-1">
            Sequenced milk-run corridors along regional arterial highways.
          </p>
        </div>

        <div className="text-xs font-mono text-slate-500 font-bold">
          Active Fleet: 14-ft Containers · Max 8 Orders / Route
        </div>
      </div>

      {/* Two-Column Master / Detail Layout */}
      {loading ? (
        <div className="p-12 text-center border-2 border-[#0E0F18] bg-white flex flex-col items-center justify-center gap-3 shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
          <Loader2 className="w-6 h-6 animate-spin text-[#0E0F18]" />
          <span className="text-xs font-mono font-bold text-slate-500 uppercase">Loading Corridors & Sequenced Routes from Database...</span>
        </div>
      ) : routes.length === 0 ? (
        <div className="p-12 text-center border-2 border-[#0E0F18] bg-white text-slate-400 font-mono text-xs shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
          No active routes dispatched yet. Consolidate pooled orders to create a route.
        </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Routes Selector List */}
        <div className="lg:col-span-4 space-y-4">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold block">
            Scheduled Corridors ({routes.length})
          </span>

          <div className="space-y-3">
            {routes.map((route) => {
              const isSelected = route.id === activeRoute?.id;
              return (
                <div
                  key={route.id}
                  onClick={() => setSelectedRouteId(route.id)}
                  className={`p-6 border-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#0E0F18] bg-white shadow-[4px_4px_0px_#0E0F18]'
                      : 'border-black/[0.1] bg-[#FAF9F5] hover:border-black/[0.3]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-mono text-slate-500 mb-1">
                    <span className="font-bold text-[#0E0F18]">{route.routeCode}</span>
                    <span>{route.date}</span>
                  </div>

                  <h3 className="font-display font-black text-lg text-[#0E0F18]">
                    {route.corridorName}
                  </h3>

                  <div className="mt-4 pt-3 border-t border-black/[0.06] flex items-center justify-between text-xs font-mono">
                    <span>{route.ordersCount} / 8 Stops</span>
                    <span
                      className={`font-bold ${
                        route.utilizationPercentage === 100 ? 'text-emerald-700' : 'text-slate-700'
                      }`}
                    >
                      {route.utilizationPercentage}% Utilized
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Route Waypoint Stops Sequence */}
        <div className="lg:col-span-8 bg-white border-2 border-[#0E0F18] p-8 sm:p-12 shadow-[6px_6px_0px_rgba(14,15,24,0.06)] space-y-10">
          {activeRoute ? (
            <>
              {/* Route Summary Top Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b-2 border-[#0E0F18]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse" />
                    <span className="text-xs font-mono uppercase tracking-widest text-emerald-800 font-bold">
                      {activeRoute.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <h2 className="font-display font-black text-2xl sm:text-3xl text-[#0E0F18]">
                    {activeRoute.corridorName}
                  </h2>
                  <p className="text-xs text-slate-500 font-mono">
                    Carrier: {activeRoute.vehicleCode} · Driver: {activeRoute.driverName}
                  </p>
                </div>

                <div className="flex items-baseline gap-6 text-right">
                  <div>
                    <span className="text-[11px] font-mono uppercase text-slate-400 font-bold block">Vehicle Cost</span>
                    <span className="font-display font-extrabold text-2xl text-[#0E0F18]">
                      ₹{activeRoute.fixedVehicleCost}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] font-mono uppercase text-slate-400 font-bold block">Cost / Order</span>
                    <span className="font-display font-extrabold text-2xl text-emerald-700">
                      ₹{Math.round(activeRoute.costPerOrder)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Waypoint Stops Timeline Sequence */}
              <div className="space-y-6">
                <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block">
                  Sequential Stop Itinerary (No Backtracking)
                </span>

                <div className="space-y-4">
                  {/* Origin Depot */}
                  <div className="p-4 bg-[#FAF9F5] border border-black/[0.1] flex items-center justify-between text-xs font-mono">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded bg-[#0E0F18] text-white flex items-center justify-center font-bold">
                        HUB
                      </span>
                      <div>
                        <strong className="text-sm text-[#0E0F18] block">Turbhe MIDC Furniture Depot</strong>
                        <span className="text-slate-500">Staging, loading & safety tie-down check</span>
                      </div>
                    </div>
                    <span className="text-slate-500 font-bold">09:30 AM DEPARTURE</span>
                  </div>

                  {/* Delivery Stops */}
                  {activeRoute.stops.map((stop) => (
                    <div
                      key={stop.id}
                      className="p-5 border-2 border-black/[0.12] hover:border-[#0E0F18] transition-all bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-4">
                        <span className="w-8 h-8 rounded-full bg-[#0E0F18] text-white flex items-center justify-center font-mono font-bold text-xs shrink-0 mt-0.5">
                          {stop.sequence}
                        </span>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <h4 className="font-display font-extrabold text-base text-[#0E0F18]">
                              {stop.destinationArea}
                            </h4>
                            <span className="text-xs text-slate-400 font-mono">
                              ({stop.shopName})
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 font-medium">
                            {stop.itemSummary}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Deliver to: <strong className="text-slate-700">{stop.customerName}</strong> · {stop.destinationAddress}
                          </p>
                        </div>
                      </div>

                      <div className="text-right sm:self-center shrink-0">
                        <span className="font-mono text-xs font-bold text-[#0E0F18] block">
                          ETA {stop.estimatedArrival}
                        </span>
                        <span
                          className={`inline-block px-2 py-0.5 text-[10px] font-mono font-bold uppercase rounded mt-1 border ${
                            stop.status === 'DELIVERED'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : 'bg-slate-100 text-slate-700 border-slate-300'
                          }`}
                        >
                          {stop.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="p-12 text-center text-slate-500">No route selected.</div>
          )}
        </div>
      </div>
      )}
    </div>
  );
}

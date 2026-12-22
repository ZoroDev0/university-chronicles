'use client';

import React, { useState } from 'react';
import { useFurniRoute } from '../context/FurniRouteContext';
import { DeliveryOrder, DeliveryRoute } from '../lib/types';
import { CustomerValueCallout } from './CustomerValueCallout';
import { ProofOfDeliveryModal } from './ProofOfDeliveryModal';
import {
  Truck,
  Phone,
  Navigation,
  MapPin,
  Camera,
  Smartphone,
  Maximize2,
  CheckCircle2,
} from 'lucide-react';

interface DriverMobileViewProps {
  onNavigateTab: (tab: string) => void;
}

export function DriverMobileView({ onNavigateTab }: DriverMobileViewProps) {
  const { routes, orders, updateOrderStatus } = useFurniRoute();
  const [isMobileFrame, setIsMobileFrame] = useState(true);
  const [selectedOrderForPod, setSelectedOrderForPod] = useState<DeliveryOrder | null>(null);

  const activeRoute: DeliveryRoute =
    routes.find((r) => r.status === 'Dispatched') ||
    routes.find((r) => r.status === 'Consolidated') ||
    routes[0];

  const routeOrders = orders.filter((o) => activeRoute?.orderIds.includes(o.id));
  const deliveredCount = routeOrders.filter((o) => o.status === 'Delivered').length;
  const progressPercent = routeOrders.length > 0 ? Math.round((deliveredCount / routeOrders.length) * 100) : 0;

  const handleStartDelivery = (orderId: string) => {
    updateOrderStatus(orderId, 'Out for Delivery');
  };

  return (
    <div className="space-y-6">
      <CustomerValueCallout
        headline="Driver App & Digital Proof-of-Delivery: Protecting Merchants from Damage Claims"
        subtext="Traditional furniture deliveries face high dispute rates regarding scratches, late arrivals, and missing parts. FurniRoute's driver interface provides turn-by-turn consolidated sequencing and mandatory digital proof-of-delivery (photo + customer signature), ensuring transparency for both the retailer and end-customer."
        metric={`${deliveredCount} / ${routeOrders.length} Done`}
        badge="LAST-MILE TRANSPARENCY"
        variant="purple"
      />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Truck className="w-5 h-5 text-indigo-500" />
          <h2 className="text-lg font-black text-slate-900 dark:text-white">
            Driver Execution Portal
          </h2>
          <span className="text-xs font-bold text-slate-500">
            (Rajesh Kumar · MH-46-AY-8821)
          </span>
        </div>

        <button
          onClick={() => setIsMobileFrame(!isMobileFrame)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition"
        >
          {isMobileFrame ? <Maximize2 className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
          <span>{isMobileFrame ? 'Expand Full Width' : 'Simulate Mobile Phone'}</span>
        </button>
      </div>

      <div className={`mx-auto transition-all duration-300 ${isMobileFrame ? 'max-w-md' : 'max-w-4xl'}`}>
        <div className="bg-slate-950 text-white rounded-[32px] p-3 shadow-2xl border-4 border-slate-800">
          <div className="bg-slate-900 rounded-[24px] p-4 text-slate-100 space-y-4 overflow-hidden min-h-[640px] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 pb-3 border-b border-slate-800">
                <span className="font-mono font-bold text-white">FurniRoute Driver App</span>
                <span className="flex items-center gap-1 font-semibold text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  GPS Online
                </span>
              </div>

              <div className="mt-3 p-3.5 rounded-2xl bg-slate-850 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Today's Assigned Route</span>
                    <h3 className="text-base font-extrabold text-white">
                      {activeRoute?.id || 'FR-R101'} · 14-ft Shared Truck
                    </h3>
                  </div>
                  <span className="text-xs font-black px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    {progressPercent}% Complete
                  </span>
                </div>

                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span>Corridor: <strong className="text-slate-200">{activeRoute?.corridor}</strong></span>
                  <span>{deliveredCount} of {routeOrders.length} delivered</span>
                </div>
              </div>
            </div>

            <div className="space-y-3 overflow-y-auto max-h-[460px] pr-1">
              {routeOrders.map((order, idx) => {
                const isDelivered = order.status === 'Delivered';
                const isOut = order.status === 'Out for Delivery';

                return (
                  <div
                    key={order.id}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      isDelivered
                        ? 'bg-teal-950/20 border-teal-500/40 text-slate-300'
                        : isOut
                        ? 'bg-amber-950/20 border-amber-500/60 ring-1 ring-amber-500/40'
                        : 'bg-slate-855 border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                              isDelivered
                                ? 'bg-teal-500 text-white'
                                : isOut
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-slate-700 text-white'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span className="font-mono text-xs font-bold text-white">
                            {order.id}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                            {order.orderSize}
                          </span>
                        </div>

                        <h4 className="text-sm font-bold text-white pt-1">
                          {order.customerName}
                        </h4>
                        <p className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {order.area} · {order.deliveryAddress}
                        </p>
                        <p className="text-[11px] text-slate-400 italic">
                          📦 {order.itemDescription} ({order.shopName})
                        </p>
                      </div>

                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          isDelivered
                            ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30'
                            : isOut
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>

                    {order.specialInstructions && (
                      <div className="mt-2 p-2 rounded-lg bg-slate-900/80 border border-slate-800 text-[10px] text-slate-400">
                        💬 <span className="text-slate-300">{order.specialInstructions}</span>
                      </div>
                    )}

                    <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => alert(`Calling customer ${order.customerName} at ${order.customerPhone}...`)}
                          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                          title="Call Customer"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => alert(`Opening navigation to ${order.deliveryAddress}, ${order.area}...`)}
                          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                          title="Navigate"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div>
                        {isDelivered ? (
                          <div className="flex items-center gap-1 text-[11px] text-teal-400 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Delivered at {order.deliveredAt}</span>
                          </div>
                        ) : isOut ? (
                          <button
                            onClick={() => setSelectedOrderForPod(order)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-teal-500 hover:bg-teal-400 text-slate-950 shadow-md transition active:scale-95"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>Mark Delivered & Upload POD</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleStartDelivery(order.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md transition active:scale-95"
                          >
                            <span>Start Delivery</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 text-center text-[11px] text-slate-500 border-t border-slate-800">
              Vehicle Capacity: 8 Orders Max · Fixed Daily Trip Cost: ₹3,200
            </div>
          </div>
        </div>
      </div>

      {selectedOrderForPod && (
        <ProofOfDeliveryModal
          isOpen={!!selectedOrderForPod}
          order={selectedOrderForPod}
          onClose={() => setSelectedOrderForPod(null)}
          onDelivered={() => setSelectedOrderForPod(null)}
        />
      )}
    </div>
  );
}


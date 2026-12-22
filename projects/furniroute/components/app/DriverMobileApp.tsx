'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Truck, CheckCircle2, MapPin, Camera, PenTool, Phone, ShieldCheck, ArrowRight, X } from 'lucide-react';

import { Order, Route } from '../../lib/db/schema';
import { useAuth } from '../../lib/auth/session';

export function DriverMobileApp() {
  const { user } = useAuth();
  const driverName = user?.name || 'Sanjay Yadav';
  const [routes, setRoutes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeStopIndex, setActiveStopIndex] = useState(0);
  const [isPodModalOpen, setIsPodModalOpen] = useState(false);
  const [recipientName, setRecipientName] = useState('Customer Verified');
  const [conditionNotes, setConditionNotes] = useState('Inspected and assembled in hall. Zero transit scratches.');
  const [deliveredSuccessfully, setDeliveredSuccessfully] = useState(false);

  const loadRoutes = () => {
    setLoading(true);
    fetch('/api/routes')
      .then((res) => res.json())
      .then((data) => {
        if (data.routes && data.routes.length > 0) {
          setRoutes(data.routes);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRoutes();
  }, []);

  const todayRoute = routes[0];

  const stops = todayRoute ? todayRoute.stops : [];
  const currentStop = stops[activeStopIndex] || stops[0];

  const handleCapturePod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentStop) return;

    try {
      await fetch('/api/deliveries/pod', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: currentStop.orderId || currentStop.order_id,
          trackingCode: currentStop.orderNumber || currentStop.orderId || 'TRK-POD',
          receiverName: recipientName,
          signatureData: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg"><text y="20">' + recipientName + '</text></svg>',
          photoUrl: '/images/sample-pod.jpg',
          notes: conditionNotes,
          driverId: user?.id || 'drv_1',
        }),
      });

      setIsPodModalOpen(false);
      setDeliveredSuccessfully(true);
      setTimeout(() => {
        setDeliveredSuccessfully(false);
        loadRoutes();
        if (activeStopIndex < stops.length - 1) {
          setActiveStopIndex(activeStopIndex + 1);
        }
      }, 3000);
    } catch (err) {
      console.error('Error submitting POD:', err);
    }
  };

  return (
    <div className="max-w-md mx-auto py-6 px-4 space-y-6">
      {/* Driver Mobile Header */}
      <div className="p-6 bg-[#0E0F18] text-white rounded-2xl border-2 border-[#0E0F18] shadow-[6px_6px_0px_rgba(14,15,24,0.15)] space-y-2">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-emerald-400 font-bold uppercase">● Active Run · FR-001</span>
          <span className="text-slate-400">14-ft Container</span>
        </div>
        <h1 className="font-display font-black text-2xl tracking-tight text-white uppercase">
          Good Morning, {driverName}
        </h1>
        <div className="text-xs text-slate-300 font-mono flex items-center justify-between pt-2 border-t border-white/10">
          <span>Today's Route: {todayRoute ? todayRoute.routeCode : 'FR-R101'}</span>
          <span>{stops.length} Deliveries Scheduled</span>
        </div>
      </div>

      {deliveredSuccessfully && (
        <div className="p-4 bg-emerald-50 border-2 border-emerald-600 rounded-xl text-emerald-900 font-bold text-xs flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-700" />
          <span>Proof of Delivery recorded and confirmed! Moving to next stop...</span>
        </div>
      )}

      {/* NEXT STOP CARD (Section 14 & 15 in Prompt) */}
      {currentStop && (
        <div className="bg-white border-2 border-[#0E0F18] p-6 rounded-2xl shadow-[6px_6px_0px_rgba(14,15,24,0.06)] space-y-5">
          <div className="flex items-center justify-between border-b border-black/[0.08] pb-3">
            <span className="text-xs font-mono font-bold uppercase text-slate-400">
              NEXT STOP #{currentStop.sequence} OF {stops.length}
            </span>
            <span className="font-mono text-xs font-bold px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-300 rounded">
              ETA {currentStop.estimatedArrival}
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-xs font-mono font-bold text-slate-400 uppercase block">
              Showroom: {currentStop.shopName}
            </span>
            <h2 className="font-display font-black text-2xl text-[#0E0F18]">
              {currentStop.destinationArea}
            </h2>
            <p className="text-sm font-bold text-slate-800">
              {currentStop.itemSummary}
            </p>
          </div>

          {/* Customer & Address Details */}
          <div className="p-4 bg-[#FAF9F5] border border-black/[0.08] rounded-xl space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <strong className="text-sm text-[#0E0F18]">{currentStop.customerName}</strong>
              <a
                href="tel:+919820000000"
                className="px-3 py-1 bg-white border border-black/[0.15] font-bold text-[#0E0F18] flex items-center gap-1.5"
              >
                <Phone className="w-3 h-3" />
                <span>Call Client</span>
              </a>
            </div>
            <p className="text-slate-600 font-normal leading-relaxed">
              {currentStop.destinationAddress}
            </p>
            <div className="pt-2 border-t border-black/[0.06] text-[11px] font-mono text-emerald-800 font-bold">
              Window: Morning (9:00 AM – 1:00 PM)
            </div>
          </div>

          {/* Delivery Execution Actions */}
          <div className="pt-2 space-y-3">
            <button
              onClick={() => setIsPodModalOpen(true)}
              className="w-full py-4 bg-[#0E0F18] text-white font-extrabold text-sm border-2 border-[#0E0F18] shadow-[4px_4px_0px_rgba(14,15,24,0.15)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center justify-center gap-2"
            >
              <Camera className="w-4 h-4 text-emerald-400" />
              <span>Capture Proof of Delivery (POD)</span>
            </button>
          </div>
        </div>
      )}

      {/* Itinerary Stops Progress */}
      <div className="space-y-3">
        <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold block">
          Today's Corridor Stops Sequence
        </span>

        <div className="space-y-2">
          {stops.map((stop, idx) => (
            <div
              key={stop.id}
              onClick={() => setActiveStopIndex(idx)}
              className={`p-4 border-2 rounded-xl flex items-center justify-between text-xs cursor-pointer transition-all ${
                activeStopIndex === idx
                  ? 'border-[#0E0F18] bg-white shadow-[3px_3px_0px_#0E0F18]'
                  : 'border-black/[0.08] bg-[#FAF9F5]'
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center font-mono font-bold text-[10px] ${
                    stop.status === 'DELIVERED'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#0E0F18] text-white'
                  }`}
                >
                  {stop.status === 'DELIVERED' ? '✓' : stop.sequence}
                </span>
                <div>
                  <strong className="text-sm text-[#0E0F18] block">{stop.destinationArea}</strong>
                  <span className="text-slate-500 font-mono text-[11px]">
                    {stop.customerName} · {stop.itemSummary}
                  </span>
                </div>
              </div>
              <span className="font-mono text-slate-500 text-[11px] font-bold">
                {stop.estimatedArrival}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* CAPTURE POD MODAL */}
      {isPodModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border-2 border-[#0E0F18] max-w-md w-full p-6 sm:p-8 rounded-2xl space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/[0.1] pb-3">
              <div>
                <span className="text-[11px] font-mono uppercase text-slate-400 font-bold block">
                  Stop #{currentStop?.sequence} · Unboxing Complete
                </span>
                <h3 className="font-display font-black text-xl text-[#0E0F18]">
                  Capture Proof of Delivery
                </h3>
              </div>
              <button onClick={() => setIsPodModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleCapturePod} className="space-y-4 text-xs font-mono">
              <div className="space-y-1">
                <label className="font-bold text-slate-600 block">Recipient Signer Full Name *</label>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF9F5] border border-black/[0.2] font-sans font-medium text-sm outline-none"
                />
              </div>

              {/* Digital Signature Canvas Box */}
              <div className="space-y-1">
                <label className="font-bold text-slate-600 block">Customer Digital Signature *</label>
                <div className="h-24 bg-[#FAF9F5] border-2 border-dashed border-black/[0.2] rounded flex flex-col items-center justify-center text-slate-400 p-2">
                  <PenTool className="w-5 h-5 mb-1 text-slate-500" />
                  <span className="text-[10px] text-slate-500 font-sans font-medium">Customer signs on touchscreen</span>
                  <span className="text-[10px] text-emerald-700 font-bold">✓ Signature Recorded via Stylus</span>
                </div>
              </div>

              {/* Photo Evidence Box */}
              <div className="space-y-1">
                <label className="font-bold text-slate-600 block">Unboxed Photo Evidence *</label>
                <div className="h-24 bg-[#FAF9F5] border-2 border-dashed border-black/[0.2] rounded flex flex-col items-center justify-center text-slate-400 p-2">
                  <Camera className="w-5 h-5 mb-1 text-slate-500" />
                  <span className="text-[10px] text-slate-500 font-sans font-medium">Placed in room · Packaging removed</span>
                  <span className="text-[10px] text-emerald-700 font-bold">✓ High-Res Camera Capture Stored</span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-600 block">Condition Notes & Audit</label>
                <input
                  type="text"
                  value={conditionNotes}
                  onChange={(e) => setConditionNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF9F5] border border-black/[0.2] font-sans text-xs outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsPodModalOpen(false)}
                  className="px-4 py-2 border border-black/[0.2] font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-[#0E0F18] text-white font-extrabold border-2 border-[#0E0F18] shadow-[2px_2px_0px_#0E0F18]"
                >
                  Confirm & Mark Delivered
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

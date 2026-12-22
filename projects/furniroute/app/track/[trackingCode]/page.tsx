'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Truck,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  User,
  Phone,
  Search,
  ArrowRight,
  Package,
} from 'lucide-react';

import { Order, ProofOfDelivery } from '../../../lib/db/schema';

export default function TrackingPage() {
  const params = useParams();
  const router = useRouter();
  const trackingCodeParam = params?.trackingCode as string;

  const [searchCode, setSearchCode] = useState(trackingCodeParam || 'TRK-84920');
  const [order, setOrder] = useState<Order | undefined>(undefined);
  const [pod, setPod] = useState<ProofOfDelivery | undefined>(undefined);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const code = trackingCodeParam || 'TRK-84920';
    setLoading(true);
    fetch("/api/orders/" + encodeURIComponent(code))
      .then((res) => res.json())
      .then((data) => {
        if (data.order) {
          setOrder(data.order);
        } else {
          setOrder(undefined);
        }
      })
      .catch(() => setOrder(undefined))
      .finally(() => setLoading(false));
  }, [trackingCodeParam]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchCode.trim()) {
      router.push(`/track/${searchCode.trim().toUpperCase()}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#12151A] flex flex-col justify-between font-sans selection:bg-[#0E0F18] selection:text-white">
      {/* Top Header */}
      <header className="px-6 sm:px-12 py-6 border-b border-black/[0.08] flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#0E0F18] text-white flex items-center justify-center font-bold text-xs">
            <Truck className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-black text-xl tracking-tight text-[#0E0F18]">
            FurniRoute
          </span>
          <span className="text-[11px] font-mono text-slate-400 uppercase tracking-widest pl-2 border-l border-black/[0.1] hidden sm:inline">
            Public Delivery Tracker
          </span>
        </Link>

        <Link
          href="/login"
          className="text-xs font-mono font-bold uppercase tracking-wider text-slate-600 hover:text-[#0E0F18]"
        >
          Partner Login →
        </Link>
      </header>

      {/* Main Container */}
      <main className="max-w-4xl w-full mx-auto px-6 py-12 space-y-10">
        {/* Search Bar */}
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              placeholder="Enter Tracking Code (e.g. TRK-84920 or FR-10482)..."
              className="w-full pl-11 pr-4 py-3.5 bg-white border-2 border-[#0E0F18] text-sm font-mono font-bold outline-none shadow-[3px_3px_0px_#0E0F18]"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3.5 bg-[#0E0F18] text-white font-extrabold text-xs uppercase tracking-wider border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.15)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
          >
            Track Order
          </button>
        </form>

        {order ? (
          <div className="bg-white border-2 border-[#0E0F18] p-8 sm:p-12 shadow-[8px_8px_0px_rgba(14,15,24,0.06)] space-y-10">
            {/* Top Overview Bar */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-8 border-b-2 border-[#0E0F18]">
              <div className="space-y-1">
                <span className="text-[11px] font-mono uppercase tracking-widest text-slate-400 font-bold block">
                  Delivery Details · {order.shopName}
                </span>
                <h1 className="font-display font-black text-3xl sm:text-4xl text-[#0E0F18] tracking-tight">
                  {order.items.map((i) => i.name).join(', ')}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 font-mono">
                  Tracking Code: <strong className="text-[#0E0F18]">{order.trackingCode}</strong> · Order #{order.orderNumber}
                </p>
              </div>

              <div className="self-start sm:self-auto text-right">
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block font-bold">
                  Status
                </span>
                <span
                  className={`inline-block px-3 py-1 text-xs font-mono font-extrabold border mt-1 ${
                    order.status === 'DELIVERED'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-amber-50 text-amber-800 border-amber-300 animate-pulse'
                  }`}
                >
                  {order.status.replace(/_/g, ' ')}
                </span>
              </div>
            </div>

            {/* Delivery Milestone Timeline */}
            <div className="space-y-6">
              <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block">
                Corridor Milestone Sequence
              </span>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 relative">
                {[
                  {
                    title: 'Order Confirmed',
                    desc: 'Registered by showroom',
                    active: true,
                    completed: true,
                  },
                  {
                    title: 'Vehicle Assigned',
                    desc: '14-ft Container FR-001',
                    active: true,
                    completed: true,
                  },
                  {
                    title: 'Out for Delivery',
                    desc: 'Driver Sanjay Yadav en route',
                    active: ['OUT_FOR_DELIVERY', 'DELIVERED'].includes(order.status),
                    completed: order.status === 'DELIVERED',
                  },
                  {
                    title: 'Delivered & Signed',
                    desc: 'Room placement sign-off',
                    active: order.status === 'DELIVERED',
                    completed: order.status === 'DELIVERED',
                  },
                ].map((step, idx) => (
                  <div
                    key={idx}
                    className={`p-4 border-2 transition-all ${
                      step.completed
                        ? 'border-[#0E0F18] bg-emerald-50'
                        : step.active
                        ? 'border-[#0E0F18] bg-white ring-2 ring-[#0E0F18]'
                        : 'border-black/[0.1] bg-[#FAF9F5] opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          step.completed
                            ? 'bg-[#0E0F18] text-white'
                            : step.active
                            ? 'bg-emerald-600 text-white animate-pulse'
                            : 'bg-slate-300 text-slate-600'
                        }`}
                      >
                        {step.completed ? '✓' : idx + 1}
                      </span>
                      <strong className="text-xs font-bold text-[#0E0F18]">{step.title}</strong>
                    </div>
                    <p className="text-[11px] text-slate-500">{step.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Destination & Logistics Spec */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
              <div className="p-6 bg-[#FAF9F5] border border-black/[0.08] space-y-3">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 block">
                  Delivery Destination
                </span>
                <div className="space-y-1">
                  <h4 className="font-display font-extrabold text-lg text-[#0E0F18]">
                    {order.customerName}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {order.deliveryAddress}
                  </p>
                </div>
                <div className="pt-2 border-t border-black/[0.06] text-xs font-mono text-slate-500">
                  Window: {order.deliveryWindow === 'MORNING_9_1' ? 'Morning 9:00 AM – 1:00 PM' : 'Afternoon 2:00 PM – 6:00 PM'}
                </div>
              </div>

              <div className="p-6 bg-[#FAF9F5] border border-black/[0.08] space-y-3">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 block">
                  Assigned Delivery Crew
                </span>
                <div className="space-y-1">
                  <h4 className="font-display font-extrabold text-lg text-[#0E0F18]">
                    Sanjay Yadav (Lead Driver)
                  </h4>
                  <p className="text-xs text-slate-600">
                    Two certified furniture handlers with padded quilts & straps
                  </p>
                </div>
                <div className="pt-2 border-t border-black/[0.06] text-xs font-mono text-emerald-800 font-bold">
                  Vehicle: 14-ft Container MH-43-AK-2901 (FR-001)
                </div>
              </div>
            </div>

            {/* Proof of Delivery Card if Available */}
            {pod && (
              <div className="p-8 border-2 border-emerald-800 bg-emerald-50/50 space-y-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-700" />
                  <h3 className="font-display font-extrabold text-lg text-emerald-950">
                    Audited Proof of Delivery Recorded
                  </h3>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">
                  {pod.notes || 'Delivered in pristine condition. Zero transit scratches.'}
                </p>
                <div className="flex items-center gap-6 pt-2 text-xs font-mono text-slate-500">
                  <span>Signed by: <strong className="text-[#0E0F18]">{pod.receiverName}</strong></span>
                  <span>Verified: <strong className="text-[#0E0F18]">{new Date(pod.timestamp || Date.now()).toLocaleTimeString()}</strong></span>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="p-12 text-center bg-white border-2 border-[#0E0F18] space-y-4">
            <Package className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="font-display font-bold text-xl text-[#0E0F18]">
              No Order Found for "{searchCode}"
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Please check the tracking number provided on your invoice or try one of our active demo codes below.
            </p>
            <div className="flex justify-center gap-2 pt-2">
              {['TRK-84920', 'TRK-84921', 'TRK-84910'].map((code) => (
                <button
                  key={code}
                  onClick={() => router.push(`/track/${code}`)}
                  className="px-3 py-1 bg-[#FAF9F5] border border-black/[0.15] text-xs font-mono font-bold hover:border-[#0E0F18]"
                >
                  {code}
                </button>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="px-6 py-6 border-t border-black/[0.08] text-center text-xs text-slate-400 font-mono">
        FurniRoute Public Dispatch Tracking · Navi Mumbai Milk-Run Corridors
      </footer>
    </div>
  );
}

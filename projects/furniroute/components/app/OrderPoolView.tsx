'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Truck, Check, ArrowRight, Filter, Search, Layers, AlertCircle } from 'lucide-react';

import { Order, OrderStatus } from '../../lib/db/schema';
import { useAuth } from '../../lib/auth/session';

interface OrderPoolViewProps {
  onNavigateTab: (tab: string) => void;
}

export function OrderPoolView({ onNavigateTab }: OrderPoolViewProps) {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('READY_FOR_POOL');
  const [destinationFilter, setDestinationFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadOrders = () => {
    setLoading(true);
    fetch('/api/orders')
      .then((res) => res.json())
      .then((data) => {
        if (data.orders) {
          setOrders(data.orders.map((o: any) => ({
            ...o,
            orderNumber: o.trackingCode || o.id,
            destinationArea: o.destinationArea || 'Kharghar',
            items: Array.isArray(o.items) ? o.items : [],
          })));
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  // Filtered orders list
  const filteredOrders = orders.filter((o) => {
    if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
    if (destinationFilter !== 'ALL' && o.destinationArea.toLowerCase() !== destinationFilter.toLowerCase()) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNumber = (o.orderNumber || o.trackingCode || '').toLowerCase().includes(q);
      const matchCustomer = (o.customerName || '').toLowerCase().includes(q);
      const matchShop = (o.shopName || '').toLowerCase().includes(q);
      const matchItem = Array.isArray(o.items) && o.items.some((i: any) => (i.name || '').toLowerCase().includes(q));
      if (!matchNumber && !matchCustomer && !matchShop && !matchItem) return false;
    }
    return true;
  });

  const toggleSelectOrder = (id: string) => {
    if (selectedOrderIds.includes(id)) {
      setSelectedOrderIds(selectedOrderIds.filter((item) => item !== id));
    } else {
      if (selectedOrderIds.length >= 8) {
        alert('14-ft container truck capacity is strictly capped at 8 orders.');
        return;
      }
      setSelectedOrderIds([...selectedOrderIds, id]);
    }
  };

  const selectedOrders = orders.filter((o) => selectedOrderIds.includes(o.id));
  const capacityCount = selectedOrders.length;
  const fixedCost = 3200;
  const costPerOrder = capacityCount > 0 ? fixedCost / capacityCount : 0;
  const utilizationPct = Math.round((capacityCount / 8) * 100);

  const handleCreateConsolidatedRoute = async () => {
    if (capacityCount === 0) return;
    try {
      const res = await fetch('/api/routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Sion-Panvel Express',
          corridor: 'Sion-Panvel Highway Spine',
          orderIds: selectedOrderIds,
          stops: selectedOrders.map((o, idx) => ({
            sequence: idx + 1,
            orderId: o.id,
            orderNumber: o.orderNumber,
            shopName: o.shopName,
            customerName: o.customerName,
            destinationArea: o.destinationArea,
            status: 'PENDING',
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.route) throw new Error(data.error || 'Error generating route');
      loadOrders();
      setSelectedOrderIds([]);
      setSuccessMessage(`Consolidated Route ${data.route.route_code} generated successfully with ${data.route.total_orders} orders!`);
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err: any) {
      alert(err.message || 'Error generating route');
    }
  };

  return (
    <div className="space-y-12 py-8">
      {/* Header */}
      <div className="border-b-2 border-[#0E0F18] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-1">
            Consolidation Staging Pool
          </span>
          <h1 className="font-display font-black text-4xl sm:text-5xl text-[#0E0F18] tracking-tight">
            Order Pool
          </h1>
          <p className="text-base sm:text-lg text-slate-600 font-normal mt-1">
            Cluster nearby retail deliveries onto scheduled 14-ft milk-run corridors.
          </p>
        </div>

        <button
          onClick={() => {
            // Select all ready/pooled orders up to 8
            const readyIds = orders
              .filter((o) => ['POOLED', 'READY_FOR_POOL'].includes(o.status))
              .map((o) => o.id)
              .slice(0, 8);
            setSelectedOrderIds(readyIds);
          }}
          className="text-xs font-mono font-bold text-slate-700 hover:text-[#0E0F18] px-3 py-1.5 bg-[#FAF9F5] border border-black/[0.15]"
        >
          Select All Staged ({orders.filter((o) => ['POOLED', 'READY_FOR_POOL'].includes(o.status)).length})
        </button>
      </div>

      {successMessage && (
        <div className="p-4 bg-emerald-50 border-2 border-emerald-700 text-emerald-900 font-bold text-xs flex items-center justify-between">
          <span>✓ {successMessage}</span>
          <button onClick={() => onNavigateTab('routes')} className="underline">View in Routes →</button>
        </div>
      )}

      {/* SMART CONSOLIDATION WORKBENCH (Section 10 in prompt) */}
      <div className="border-2 border-[#0E0F18] bg-white p-6 sm:p-8 shadow-[6px_6px_0px_rgba(14,15,24,0.06)] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-black/[0.08] pb-4">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#0E0F18]" />
            <h2 className="font-display font-extrabold text-xl text-[#0E0F18]">
              Smart Consolidation Engine
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-500 font-bold">
            Standard Corridor: Sion-Panvel Highway (Kharghar → Belapur → Nerul)
          </span>
        </div>

        {/* Workbench Key Indicators Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 text-xs font-mono">
          <div className="space-y-1">
            <span className="text-slate-400 font-bold uppercase block">Selected Orders</span>
            <span className="font-display font-black text-2xl sm:text-3xl text-[#0E0F18] block">
              {capacityCount} / 8 Units
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-slate-400 font-bold uppercase block">Target Vehicle</span>
            <span className="font-display font-black text-2xl sm:text-3xl text-[#0E0F18] block">
              FR-002 (14 FT)
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-slate-400 font-bold uppercase block">Utilization</span>
            <span
              className={`font-display font-black text-2xl sm:text-3xl block ${
                utilizationPct === 100 ? 'text-emerald-700' : 'text-[#0E0F18]'
              }`}
            >
              {utilizationPct}%
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-slate-400 font-bold uppercase block">Fixed Truck Cost</span>
            <span className="font-display font-black text-2xl sm:text-3xl text-[#0E0F18] block">
              ₹3,200
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-emerald-700 font-bold uppercase block">Cost Per Order</span>
            <span className="font-display font-black text-2xl sm:text-3xl text-emerald-700 block">
              {capacityCount > 0 ? `₹${Math.round(costPerOrder)}` : '—'}
            </span>
          </div>
        </div>

        {/* Action Bar */}
        <div className="pt-4 border-t border-black/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-slate-600 font-medium">
            {capacityCount === 0 && 'Select compatible orders below to assemble a route.'}
            {capacityCount > 0 && capacityCount < 8 && (
              <span className="text-slate-700 font-semibold">
                {capacityCount} orders selected ({8 - capacityCount} slots remaining for full 100% capacity).
              </span>
            )}
            {capacityCount === 8 && (
              <span className="text-emerald-800 font-bold">
                ✓ Full 8-order capacity reached! Optimal ₹400/order unit economics unlocked.
              </span>
            )}
          </div>

          <button
            onClick={handleCreateConsolidatedRoute}
            disabled={capacityCount === 0}
            className={`px-8 py-3.5 font-extrabold text-xs uppercase tracking-wider border-2 transition-all flex items-center gap-2 ${
              capacityCount > 0
                ? 'bg-[#0E0F18] text-white border-[#0E0F18] shadow-[4px_4px_0px_#0E0F18] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5'
                : 'bg-slate-200 text-slate-400 border-slate-300 cursor-not-allowed'
            }`}
          >
            <span>Create Route ({capacityCount} Orders)</span>
            <ArrowRight className="w-4 h-4 text-emerald-400" />
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-center text-xs font-mono">
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <span className="text-slate-400 font-bold">STATUS:</span>
          {['ALL', 'READY_FOR_POOL', 'POOLED', 'OUT_FOR_DELIVERY', 'DELIVERED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 border font-bold ${
                statusFilter === st
                  ? 'bg-[#0E0F18] text-white border-[#0E0F18]'
                  : 'bg-white text-slate-700 border-black/[0.1] hover:border-[#0E0F18]'
              }`}
            >
              {st.replace(/_/g, ' ')}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order, customer, item..."
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-black/[0.15] text-xs font-medium outline-none"
            />
          </div>
        </div>
      </div>

      {/* Orders Relational Table */}
      <div className="border-2 border-[#0E0F18] bg-white overflow-x-auto shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
        <table className="w-full text-left text-xs font-sans border-collapse">
          <thead>
            <tr className="border-b-2 border-[#0E0F18] bg-[#FAF9F5] font-mono text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="p-4 w-10 text-center">Select</th>
              <th className="p-4">Order ID</th>
              <th className="p-4">Showroom Shop</th>
              <th className="p-4">Customer & Destination</th>
              <th className="p-4">Furniture Items</th>
              <th className="p-4">Window</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.08]">
            {filteredOrders.map((order) => {
              const isSelected = selectedOrderIds.includes(order.id);
              return (
                <tr
                  key={order.id}
                  className={`hover:bg-[#FAF9F5] transition-colors ${
                    isSelected ? 'bg-emerald-50/60 font-medium' : ''
                  }`}
                >
                  <td className="p-4 text-center">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelectOrder(order.id)}
                      className="w-4 h-4 cursor-pointer accent-[#0E0F18]"
                    />
                  </td>
                  <td className="p-4 font-mono font-bold text-[#0E0F18]">
                    {order.orderNumber}
                  </td>
                  <td className="p-4 font-semibold text-slate-700">
                    {order.shopName}
                  </td>
                  <td className="p-4 space-y-0.5">
                    <strong className="text-[#0E0F18] block">{order.customerName}</strong>
                    <span className="text-[11px] text-slate-500 font-mono block">
                      {order.destinationArea} · {order.destinationAddress}
                    </span>
                  </td>
                  <td className="p-4">
                    {order.items.map((i) => (
                      <span key={i.id} className="block text-slate-800 font-medium">
                        {i.name} ({i.size})
                      </span>
                    ))}
                  </td>
                  <td className="p-4 font-mono text-slate-500 text-[11px]">
                    {order.deliveryWindow === 'MORNING_9_1' ? 'Morning 9-1' : 'Afternoon 2-6'}
                  </td>
                  <td className="p-4">
                    <span
                      className={`inline-block px-2.5 py-1 text-[10px] font-mono font-bold uppercase rounded border ${
                        order.status === 'DELIVERED'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : order.status === 'OUT_FOR_DELIVERY'
                          ? 'bg-blue-50 text-blue-800 border-blue-300'
                          : order.status === 'ROUTE_ASSIGNED'
                          ? 'bg-purple-50 text-purple-800 border-purple-300'
                          : 'bg-amber-50 text-amber-800 border-amber-300'
                      }`}
                    >
                      {order.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

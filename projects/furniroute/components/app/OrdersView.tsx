'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Package,
  Search,
  Filter,
  Plus,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Truck,
  CheckCircle2,
  Clock,
  AlertCircle,
} from 'lucide-react';

export function OrdersView() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [shopFilter, setShopFilter] = useState('ALL');

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const url = new URL('/api/orders', window.location.origin);
      if (statusFilter !== 'ALL') url.searchParams.set('status', statusFilter);
      if (searchQuery.trim()) url.searchParams.set('search', searchQuery.trim());

      const res = await fetch(url.toString());
      const data = await res.json();
      if (data.orders) setOrders(data.orders);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrders();
  };

  const filteredOrders = orders.filter((o) => {
    if (shopFilter !== 'ALL' && o.shop_name !== shopFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b-2 border-[#0E0F18]">
        <div>
          <h2 className="font-display font-black text-3xl text-[#0E0F18] tracking-tight">
            Order Management & Dispatch Stream
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 font-normal">
            Real-time delivery orders pooled across participating furniture showrooms.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchOrders}
            className="p-2.5 bg-white border-2 border-[#0E0F18] hover:bg-slate-50 text-[#0E0F18]"
            title="Refresh database"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <Link
            href="/app/order-pool"
            className="flex items-center gap-2 px-5 py-2.5 bg-[#0E0F18] text-white text-xs font-black uppercase tracking-wider border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.2)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
          >
            <Truck className="w-4 h-4 text-emerald-400" />
            <span>Launch Route Consolidation</span>
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border-2 border-[#0E0F18] p-4 shadow-[4px_4px_0px_rgba(14,15,24,0.08)] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex-1 relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by tracking code (e.g. TRK-84920), customer, or locality..."
            className="w-full px-4 py-2.5 pl-10 bg-[#FAF9F5] border-2 border-black/[0.12] focus:border-[#0E0F18] outline-none text-xs font-medium"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        </form>

        {/* Filters */}
        <div className="flex items-center gap-3 text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 uppercase font-bold text-[10px]">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-[#FAF9F5] border-2 border-black/[0.12] font-bold text-[#0E0F18] outline-none"
            >
              <option value="ALL">All Statuses ({orders.length})</option>
              <option value="READY_FOR_POOL">Ready for Pool</option>
              <option value="ROUTE_ASSIGNED">Route Assigned</option>
              <option value="DISPATCHED">Dispatched</option>
              <option value="DELIVERED">Delivered</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-400 uppercase font-bold text-[10px]">Showroom:</span>
            <select
              value={shopFilter}
              onChange={(e) => setShopFilter(e.target.value)}
              className="px-3 py-2 bg-[#FAF9F5] border-2 border-black/[0.12] font-bold text-[#0E0F18] outline-none"
            >
              <option value="ALL">All Showrooms</option>
              <option value="Royal Furniture Gallery">Royal Furniture</option>
              <option value="Urban Living Concepts">Urban Living</option>
              <option value="HomeCraft Teak Studio">HomeCraft Teak</option>
              <option value="Wood & Co. Artisans">Wood & Co.</option>
            </select>
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white border-2 border-[#0E0F18] shadow-[6px_6px_0px_rgba(14,15,24,0.08)] overflow-x-auto">
        <table className="w-full text-left text-xs font-sans">
          <thead className="bg-[#FAF9F5] border-b-2 border-[#0E0F18] font-mono uppercase text-[11px] font-bold text-slate-600">
            <tr>
              <th className="p-4">Tracking ID</th>
              <th className="p-4">Showroom</th>
              <th className="p-4">Customer & Address</th>
              <th className="p-4">Destination Zone</th>
              <th className="p-4">Window</th>
              <th className="p-4">Capacity</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.08]">
            {loading ? (
              <tr>
                <td colSpan={8} className="p-12 text-center text-slate-400 font-mono">
                  Loading orders from database...
                </td>
              </tr>
            ) : filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-12 text-center text-slate-400 font-mono space-y-2">
                  <Package className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="font-bold text-slate-600">No matching orders found</p>
                  <p className="text-[11px]">Adjust your filters or submit a new delivery booking.</p>
                </td>
              </tr>
            ) : (
              filteredOrders.map((ord) => {
                const isDispatched = ord.status === 'DISPATCHED' || ord.status === 'OUT_FOR_DELIVERY';
                const isDelivered = ord.status === 'DELIVERED';

                return (
                  <tr key={ord.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 font-mono font-bold text-[#0E0F18]">
                      <Link href={`/track/${ord.tracking_code}`} className="hover:underline flex items-center gap-1 text-[#0E0F18]">
                        <span>{ord.tracking_code}</span>
                        <ExternalLink className="w-3 h-3 text-slate-400" />
                      </Link>
                    </td>
                    <td className="p-4 font-bold text-[#0E0F18]">
                      {ord.shop_name}
                    </td>
                    <td className="p-4 max-w-xs">
                      <span className="font-bold text-[#0E0F18] block">{ord.customer_name}</span>
                      <span className="text-slate-500 text-[11px] block truncate">{ord.delivery_address}</span>
                      <span className="text-slate-400 text-[10px] font-mono">{ord.customer_phone}</span>
                    </td>
                    <td className="p-4 font-mono text-slate-700 font-bold">
                      {ord.destination_zone}
                    </td>
                    <td className="p-4 font-mono text-[11px] text-slate-600">
                      {ord.delivery_window === 'MORNING_9_1' ? '9 AM - 1 PM' : '2 PM - 6 PM'}
                    </td>
                    <td className="p-4 font-mono">
                      <span className="px-2 py-0.5 bg-slate-100 border border-black/[0.1] rounded font-bold">
                        {ord.total_units} Unit
                      </span>
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-mono font-bold uppercase rounded border ${
                          isDelivered
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                            : isDispatched
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {ord.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <Link
                        href={`/track/${ord.tracking_code}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#FAF9F5] border border-black/[0.15] hover:border-[#0E0F18] text-[#0E0F18] font-bold text-[11px] font-mono transition-colors"
                      >
                        <span>Track</span>
                        <ChevronRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

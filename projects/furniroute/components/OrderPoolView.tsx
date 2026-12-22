'use client';

import React, { useState } from 'react';
import { useFurniRoute } from '../context/FurniRouteContext';
import { CustomerValueCallout } from './CustomerValueCallout';
import { SmartConsolidationModal } from './SmartConsolidationModal';
import {
  Sparkles,
  Search,
  CheckCircle,
  ArrowRight,
  Plus,
} from 'lucide-react';

interface OrderPoolViewProps {
  onNavigateTab: (tab: string) => void;
}

export function OrderPoolView({ onNavigateTab }: OrderPoolViewProps) {
  const { orders, activeConsolidationSuggestions, updateOrderStatus } = useFurniRoute();
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isConsolidationModalOpen, setIsConsolidationModalOpen] = useState(false);

  const filterTabs = [
    'All',
    'Ready',
    'Pending Consolidation',
    'Consolidated',
    'Assigned',
    'Delivered',
  ];

  const filteredOrders = orders.filter((order) => {
    if (filterStatus === 'Ready' && order.status !== 'Ready') return false;
    if (
      filterStatus === 'Pending Consolidation' &&
      !['Ready', 'Booked'].includes(order.status)
    )
      return false;
    if (filterStatus === 'Consolidated' && order.status !== 'Consolidated') return false;
    if (filterStatus === 'Assigned' && order.status !== 'Assigned' && order.status !== 'Out for Delivery')
      return false;
    if (filterStatus === 'Delivered' && order.status !== 'Delivered') return false;

    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const match =
        order.id.toLowerCase().includes(q) ||
        order.shopName.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.area.toLowerCase().includes(q) ||
        order.itemDescription.toLowerCase().includes(q);
      if (!match) return false;
    }

    return true;
  });

  const topSuggestion = activeConsolidationSuggestions[0];

  return (
    <div className="space-y-6">
      <CustomerValueCallout
        headline="Order Consolidation Pool: Eliminating 1-Shop-1-Truck Inefficiencies"
        subtext="When 18 local furniture shops deliver individually, they pay ₹27,000+ to on-demand tempo aggregators. FurniRoute's order pool ingests ready orders, analyzes corridor proximity and time windows, and automatically batches them into shared 14-ft delivery runs."
        metric="68% Avg Cost Cut"
        badge="SUPPLY CHAIN EFFICIENCY"
        variant="blue"
      />

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <span>FurniRoute Order Pool</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold">
              {filteredOrders.length} orders
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor incoming furniture dispatch requests across regional retail clusters
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button
            onClick={() => onNavigateTab('shop')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Book New Delivery</span>
          </button>

          {topSuggestion && (
            <button
              onClick={() => setIsConsolidationModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20 transition active:scale-95"
            >
              <Sparkles className="w-4 h-4 text-slate-950" />
              <span>Smart Consolidate ({topSuggestion.recommendedOrders.length} Ready)</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-1 md:pb-0">
          {filterTabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setFilterStatus(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                filterStatus === tab
                  ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative shrink-0 w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order ID, customer, area..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-850 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Shop</th>
                <th className="py-3 px-4">Customer & Phone</th>
                <th className="py-3 px-4">Destination Area</th>
                <th className="py-3 px-4">Size & Units</th>
                <th className="py-3 px-4">Ready Time</th>
                <th className="py-3 px-4">Delivery Window</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Route Assignment</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-400">
                    No orders match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const isDelivered = order.status === 'Delivered';
                  const isConsolidated =
                    order.status === 'Consolidated' ||
                    order.status === 'Assigned' ||
                    order.status === 'Out for Delivery';

                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                        {order.id}
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                          {order.shopName}
                        </span>
                        <span className="text-[10px] text-slate-400">{order.shopContact}</span>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-medium text-slate-900 dark:text-slate-100 block">
                          {order.customerName}
                        </span>
                        <span className="text-[10px] text-slate-400">{order.customerPhone}</span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {order.area}
                          </span>
                          <span className="text-[10px] text-slate-400">({order.corridor})</span>
                        </div>
                        <span className="text-[10px] text-slate-400 truncate max-w-[140px] block" title={order.deliveryAddress}>
                          {order.deliveryAddress}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                            order.orderSize === 'Small'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300'
                              : order.orderSize === 'Medium'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                              : 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300'
                          }`}
                        >
                          {order.orderSize} ({order.sizeUnits} unit)
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5 truncate max-w-[120px]" title={order.itemDescription}>
                          {order.itemDescription}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {order.readyTime}
                        <span className="text-[10px] text-slate-400 block">{order.orderReadyDate}</span>
                      </td>

                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        <span className="font-medium">{order.preferredWindow.split(' ')[0]}</span>
                        <span className="text-[10px] text-slate-400 block">
                          {order.preferredWindow.match(/\((.*?)\)/)?.[1] || ''}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isDelivered
                              ? 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300'
                              : order.status === 'Out for Delivery'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                              : isConsolidated
                              ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                          }`}
                        >
                          {isDelivered && <CheckCircle className="w-3 h-3 text-teal-600" />}
                          {order.status}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        {order.routeId ? (
                          <div>
                            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                              {order.routeId}
                            </span>
                            <span className="text-[10px] text-slate-400 block">
                              Stop #{order.stopSequence || 1}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px] italic">
                            Unassigned Pool
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        {order.status === 'Ready' && (
                          <button
                            onClick={() => setIsConsolidationModalOpen(true)}
                            className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                          >
                            Consolidate
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}

                        {order.status === 'Booked' && (
                          <button
                            onClick={() => updateOrderStatus(order.id, 'Ready')}
                            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            Mark Ready
                          </button>
                        )}

                        {isDelivered && order.proofOfDelivery && (
                          <button
                            onClick={() => alert(`Proof of Delivery for ${order.id}:\nRecipient: ${order.proofOfDelivery?.recipientName}\nDelivered at: ${order.deliveredAt}\nNotes: ${order.proofOfDelivery?.notes}`)}
                            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline"
                          >
                            View POD
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isConsolidationModalOpen && topSuggestion && (
        <SmartConsolidationModal
          isOpen={isConsolidationModalOpen}
          onClose={() => setIsConsolidationModalOpen(false)}
          suggestion={topSuggestion}
          onSuccess={() => {
            setIsConsolidationModalOpen(false);
            onNavigateTab('routes');
          }}
        />
      )}
    </div>
  );
}


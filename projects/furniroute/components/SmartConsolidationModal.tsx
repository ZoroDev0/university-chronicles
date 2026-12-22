'use client';

import React, { useState } from 'react';
import { ConsolidationSuggestion } from '../lib/types';
import { useFurniRoute } from '../context/FurniRouteContext';
import { VEHICLE_CONFIG } from '../lib/calculations';
import {
  Sparkles,
  Truck,
  CheckCircle,
  X,
  AlertTriangle,
  ShieldCheck,
  Check,
} from 'lucide-react';

interface SmartConsolidationModalProps {
  isOpen: boolean;
  onClose: () => void;
  suggestion: ConsolidationSuggestion;
  onSuccess: () => void;
}

export function SmartConsolidationModal({
  isOpen,
  onClose,
  suggestion,
  onSuccess,
}: SmartConsolidationModalProps) {
  const { createNewRoute, vehicles } = useFurniRoute();
  const [selectedVehicleId, setSelectedVehicleId] = useState('FR-V002');
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>(
    suggestion.recommendedOrders.map((o) => o.id)
  );

  if (!isOpen) return null;

  const handleToggleOrder = (orderId: string) => {
    if (selectedOrderIds.includes(orderId)) {
      if (selectedOrderIds.length <= 1) {
        alert('A route must contain at least 1 order.');
        return;
      }
      setSelectedOrderIds(selectedOrderIds.filter((id) => id !== orderId));
    } else {
      if (selectedOrderIds.length >= VEHICLE_CONFIG.CAPACITY_UNITS) {
        alert(
          `Vehicle Capacity Limit Reached! A 14-ft vehicle can only carry ${VEHICLE_CONFIG.CAPACITY_UNITS} medium orders. Additional orders will be queued for the Next Route.`
        );
        return;
      }
      setSelectedOrderIds([...selectedOrderIds, orderId]);
    }
  };

  const currentOrderCount = selectedOrderIds.length;
  const currentUtilRate = Math.min(100, Math.round((currentOrderCount / VEHICLE_CONFIG.CAPACITY_UNITS) * 100));
  const currentCostPerOrder = Number((VEHICLE_CONFIG.DAILY_COST / currentOrderCount).toFixed(2));

  const handleAcceptRoute = () => {
    const approvedOrders = suggestion.recommendedOrders.filter((o) =>
      selectedOrderIds.includes(o.id)
    );
    const updatedSuggestion: ConsolidationSuggestion = {
      ...suggestion,
      recommendedOrders: approvedOrders,
      totalUnits: approvedOrders.length,
      utilizationRate: currentUtilRate,
      costPerOrder: currentCostPerOrder,
    };

    createNewRoute(updatedSuggestion, selectedVehicleId);
    onSuccess();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  Smart Consolidation Proposal
                </h3>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950">
                  AI Algorithmic Dispatch
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Corridor: <strong className="text-slate-700 dark:text-slate-300">{suggestion.corridor}</strong> · Window: <strong className="text-slate-700 dark:text-slate-300">{suggestion.window}</strong>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/30">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  Route Consolidation Logic Explanation
                </h4>
                <p className="text-xs text-emerald-900 dark:text-emerald-200 mt-0.5 leading-relaxed">
                  {suggestion.rationale}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-500 font-medium block">Allocated Vehicle</span>
              <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5 mt-0.5">
                <Truck className="w-4 h-4 text-emerald-500" />
                14-ft Shared Truck
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-500 font-medium block">Capacity Load</span>
              <span className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 block">
                {currentOrderCount} / {VEHICLE_CONFIG.CAPACITY_UNITS} medium orders
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-500 font-medium block">Capacity Utilization</span>
              <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                {currentUtilRate}%
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] text-slate-500 font-medium block">Est. Cost / Order</span>
              <span className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5 block">
                ₹{currentCostPerOrder.toFixed(2)}
              </span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Recommended Orders for Route ({currentOrderCount} selected)
              </h4>
              <span className="text-[11px] text-slate-500">
                Click order to toggle inclusion
              </span>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {suggestion.recommendedOrders.map((order, idx) => {
                const isSelected = selectedOrderIds.includes(order.id);
                return (
                  <div
                    key={order.id}
                    onClick={() => handleToggleOrder(order.id)}
                    className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between text-xs ${
                      isSelected
                        ? 'border-emerald-500/50 bg-emerald-50/50 dark:bg-emerald-950/20'
                        : 'border-slate-200 dark:border-slate-800 opacity-60 bg-slate-50 dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                          isSelected
                            ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                            : 'border-slate-400 dark:border-slate-600'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">
                            Stop {idx + 1}: {order.id}
                          </span>
                          <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium text-[10px]">
                            {order.orderSize}
                          </span>
                          <span className="text-slate-500">· {order.shopName}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {order.itemDescription} → <strong className="text-slate-700 dark:text-slate-200">{order.area}</strong> ({order.deliveryAddress})
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="font-bold text-slate-900 dark:text-white">
                        ₹{order.orderValue.toLocaleString('en-IN')}
                      </span>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block font-semibold">
                        Fee: ₹{order.deliveryFee}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {suggestion.excessOrders.length > 0 && (
            <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-500/10 space-y-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <h5 className="text-xs font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                  Capacity Guard: {suggestion.excessOrders.length} Excess Orders Moved to Next Route
                </h5>
              </div>
              <p className="text-xs text-amber-900 dark:text-amber-200">
                Rule: A single 14-foot truck cannot exceed 8 medium order equivalents. Excess orders are automatically queued for <strong>Next Route / Additional Vehicle</strong> rather than overloading.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {suggestion.excessOrders.map((ex) => (
                  <span
                    key={ex.id}
                    className="text-[11px] px-2 py-1 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 font-semibold border border-amber-500/30"
                  >
                    {ex.id} ({ex.area} - {ex.shopName})
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Select Vehicle for Assignment:</span>
            <select
              value={selectedVehicleId}
              onChange={(e) => setSelectedVehicleId(e.target.value)}
              className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.plateNumber}) - Driver: {v.driverName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition"
          >
            Reject Proposal
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => alert('Modify mode: You can uncheck/check orders in the list above to customize load before dispatch.')}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition"
            >
              Modify
            </button>
            <button
              onClick={handleAcceptRoute}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-extrabold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/25 transition active:scale-95"
            >
              <CheckCircle className="w-4 h-4" />
              <span>Accept Route & Consolidate</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


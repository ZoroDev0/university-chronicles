'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { DollarSign, FileText, CheckCircle2, Clock, ArrowDownRight, ArrowUpRight } from 'lucide-react';


export function FinanceView() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({
    totalRevenue: 284600,
    deliveryRevenue: 241200,
    operatingCost: 162400,
    driverPayouts: 48000,
    netMargin: 61700,
    marginPercent: 21.6,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/finance')
      .then((res) => res.json())
      .then((data) => {
        if (data.summary) setSummary(data.summary);
        if (data.invoices) {
          setInvoices(data.invoices.map((i: any) => ({
            ...i,
            invoiceNumber: i.invoiceNumber || ('INV-' + i.id),
            billingMonth: i.billingPeriod || 'Current Month',
            ratePerDelivery: 650,
            deliveriesCount: Number(i.totalOrders || 0),
            totalAmount: Number(i.subtotal || 0),
          })));
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-12 py-8">
      {/* Header */}
      <div className="border-b-2 border-[#0E0F18] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-1">
            Financial Ledger & Route Economics
          </span>
          <h1 className="font-display font-black text-4xl sm:text-5xl text-[#0E0F18] tracking-tight">
            Finance & Billing
          </h1>
          <p className="text-base sm:text-lg text-slate-600 font-normal mt-1">
            Platform revenue, vehicle lease costs, driver compensations, and net margins.
          </p>
        </div>

        <div className="text-xs font-mono text-slate-500 font-bold">
          Model: ₹650 Retailer Flat Fee vs ₹3,200 Vehicle Fixed Lease
        </div>
      </div>

      {/* Finance Metrics Strip (Section 18 in Prompt) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-8 border-b border-black/[0.08] pb-10">
        <div className="space-y-1">
          <span className="text-xs font-mono uppercase text-slate-400 font-bold block">TOTAL REVENUE</span>
          <span className="font-display font-black text-4xl text-[#0E0F18] block tracking-tight">
            ₹{Number(summary.totalRevenue || 284600).toLocaleString()}
          </span>
          <span className="text-xs text-slate-500 font-medium">Billed to date</span>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-mono uppercase text-slate-400 font-bold block">DELIVERY REVENUE</span>
          <span className="font-display font-black text-4xl text-[#0E0F18] block tracking-tight">
            ₹{Number(summary.deliveryRevenue || 241200).toLocaleString()}
          </span>
          <span className="text-xs text-slate-500 font-medium">From 371 completed orders</span>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-mono uppercase text-slate-400 font-bold block">OPERATING COST</span>
          <span className="font-display font-black text-4xl text-[#0E0F18] block tracking-tight">
            ₹{Number(summary.operatingCost || 162400).toLocaleString()}
          </span>
          <span className="text-xs text-slate-500 font-medium">Truck leases & fuel</span>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-mono uppercase text-slate-400 font-bold block">DRIVER PAYOUTS</span>
          <span className="font-display font-black text-4xl text-[#0E0F18] block tracking-tight">
            ₹{Number(summary.driverPayouts || 48000).toLocaleString()}
          </span>
          <span className="text-xs text-slate-500 font-medium">Lead drivers & crew</span>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-mono uppercase text-emerald-700 font-bold block">CONTRIBUTION</span>
          <span className="font-display font-black text-4xl text-emerald-700 block tracking-tight">
            ₹{Number(summary.netMargin || 61700).toLocaleString()}
          </span>
          <span className="text-xs text-emerald-700 font-bold font-mono">{summary.marginPercent || 21.6}% Net Margin</span>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-black/[0.08] pb-3">
          <h2 className="font-display font-black text-2xl text-[#0E0F18]">
            Monthly Invoices & Billing
          </h2>
          <span className="text-xs font-mono text-slate-400 font-bold">Standard 10-day settlement</span>
        </div>

        <div className="border-2 border-[#0E0F18] bg-white divide-y-2 divide-[#0E0F18] shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
          {invoices.map((inv) => (
            <div key={inv.id} className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-1">
                <span className="text-xs font-mono font-bold text-slate-400 block">
                  {inv.invoiceNumber} · {inv.billingMonth}
                </span>
                <h3 className="font-display font-extrabold text-2xl text-[#0E0F18]">
                  {inv.shopName}
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  {inv.deliveriesCount} pooled deliveries @ ₹{inv.ratePerDelivery} flat fee
                </p>
              </div>

              <div className="flex items-center gap-8 text-right">
                <div>
                  <span className="text-xs font-mono uppercase text-slate-400 block font-bold">Total Invoiced</span>
                  <span className="font-display font-black text-3xl text-[#0E0F18] block">
                    ₹{inv.totalAmount.toLocaleString()}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">Due {inv.dueDate}</span>
                </div>

                <span
                  className={`inline-block px-3 py-1 font-mono text-xs font-extrabold uppercase border ${
                    inv.status === 'PAID'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-amber-50 text-amber-800 border-amber-300'
                  }`}
                >
                  {inv.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

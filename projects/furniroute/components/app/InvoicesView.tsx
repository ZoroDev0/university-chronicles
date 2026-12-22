'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import {
  FileText,
  DollarSign,
  Search,
  Eye,
} from 'lucide-react';

import { Invoice } from '../../lib/db/schema';

export function InvoicesView() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);

  const loadInvoices = () => {
    setLoading(true);
    fetch('/api/finance')
      .then((res) => res.json())
      .then((data) => {
        if (data.invoices) {
          setInvoices(data.invoices.map((i: any) => ({
            ...i,
            invoiceNumber: i.invoiceNumber || ('INV-' + i.id),
            billingMonth: i.billingPeriod || 'Current Month',
            totalAmount: Number(i.subtotal || 0),
            subtotal: Number(i.subtotal || 0),
            ratePerDelivery: 650,
            deliveriesCount: Number(i.totalOrders || 0),
          })));
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  const markPaid = async (inv: any) => {
    try {
      await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: inv.id,
          shopId: inv.shopId,
          shopName: inv.shopName,
          amount: inv.totalAmount,
          paymentMethod: 'NEFT',
        }),
      });
      loadInvoices();
    } catch (err) {
      console.error('Error settling invoice:', err);
    }
  };

  const filteredInvoices = invoices.filter((inv) => {
    if (statusFilter !== 'ALL' && inv.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.shopName.toLowerCase().includes(q) ||
        inv.billingMonth.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalBilled = invoices.reduce((acc, i) => acc + i.totalAmount, 0);
  const totalPaid = invoices
    .filter((i) => i.status === 'PAID')
    .reduce((acc, i) => acc + i.totalAmount, 0);
  const totalPending = totalBilled - totalPaid;



  return (
    <div className="space-y-8 py-6">
      {/* 1. HEADER */}
      <div className="border-b-2 border-[#0E0F18] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-1">
            Commercial Billing Ledger
          </span>
          <h1 className="font-display font-black text-3xl sm:text-4xl text-[#0E0F18] tracking-tight">
            Invoices & Settlement
          </h1>
          <p className="text-sm sm:text-base text-slate-600 font-normal mt-1">
            Monthly consolidated statements billed to retail furniture showrooms (₹650/order).
          </p>
        </div>

        <div className="text-xs font-mono text-slate-500 font-bold">
          Billing Cycle: 1st of every month · Net-15 Terms
        </div>
      </div>

      {/* 2. STATS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono">
        <div className="p-4 bg-white border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.06)] space-y-1">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Invoiced</span>
          <span className="font-display font-black text-2xl text-[#0E0F18] block">
            ₹{totalBilled.toLocaleString()}
          </span>
          <span className="text-[10px] text-slate-500">Across {invoices.length} billing cycles</span>
        </div>

        <div className="p-4 bg-white border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.06)] space-y-1">
          <span className="text-[10px] text-emerald-700 uppercase font-bold block">Settled & Paid</span>
          <span className="font-display font-black text-2xl text-emerald-800 block">
            ₹{totalPaid.toLocaleString()}
          </span>
          <span className="text-[10px] text-slate-500">NEFT / RTGS verified</span>
        </div>

        <div className="p-4 bg-white border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.06)] space-y-1">
          <span className="text-[10px] text-amber-700 uppercase font-bold block">Outstanding Dues</span>
          <span className="font-display font-black text-2xl text-amber-800 block">
            ₹{totalPending.toLocaleString()}
          </span>
          <span className="text-[10px] text-slate-500">Due within 15 days</span>
        </div>
      </div>

      {/* 3. FILTERS & SEARCH */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className="text-slate-400 font-bold uppercase text-[10px]">Filter:</span>
          {['ALL', 'ISSUED', 'PAID', 'OVERDUE'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 border font-bold ${
                statusFilter === st
                  ? 'bg-[#0E0F18] text-white border-[#0E0F18]'
                  : 'bg-white text-slate-700 border-black/[0.1] hover:border-[#0E0F18]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice #, shop, month..."
            className="w-full pl-9 pr-3 py-1.5 bg-white border border-black/[0.15] text-xs font-medium outline-none"
          />
        </div>
      </div>

      {/* 4. INVOICES TABLE */}
      {loading ? (
        <div className="p-12 text-center border-2 border-[#0E0F18] bg-white flex flex-col items-center justify-center gap-3 shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
          <Loader2 className="w-6 h-6 animate-spin text-[#0E0F18]" />
          <span className="text-xs font-mono font-bold text-slate-500 uppercase">Loading Invoices & Billing Ledger from Database...</span>
        </div>
      ) : filteredInvoices.length === 0 ? (
        <div className="p-12 text-center border-2 border-[#0E0F18] bg-white text-slate-400 font-mono text-xs shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
          No invoices matched the active filters.
        </div>
      ) : (
      <div className="border-2 border-[#0E0F18] bg-white overflow-x-auto shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
        <table className="w-full text-left text-xs font-sans border-collapse">
          <thead>
            <tr className="border-b-2 border-[#0E0F18] bg-[#FAF9F5] font-mono text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="p-4">Invoice #</th>
              <th className="p-4">Partner Showroom</th>
              <th className="p-4">Billing Month</th>
              <th className="p-4">Deliveries</th>
              <th className="p-4">Rate / Deliv</th>
              <th className="p-4">Subtotal + GST</th>
              <th className="p-4">Total Amount</th>
              <th className="p-4">Due Date</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.08]">
            {filteredInvoices.map((inv) => (
              <tr key={inv.id} className="hover:bg-[#FAF9F5] transition-colors">
                <td className="p-4 font-mono font-bold text-[#0E0F18]">
                  {inv.invoiceNumber}
                </td>
                <td className="p-4 font-semibold text-slate-800">
                  {inv.shopName}
                </td>
                <td className="p-4 font-mono text-slate-600">
                  {inv.billingMonth}
                </td>
                <td className="p-4 font-mono font-bold text-[#0E0F18]">
                  {inv.deliveriesCount} orders
                </td>
                <td className="p-4 font-mono text-slate-600">
                  ₹{inv.ratePerDelivery}
                </td>
                <td className="p-4 font-mono text-slate-600">
                  ₹{inv.subtotal.toLocaleString()} + ₹{inv.tax.toLocaleString()}
                </td>
                <td className="p-4 font-mono font-black text-sm text-[#0E0F18]">
                  ₹{inv.totalAmount.toLocaleString()}
                </td>
                <td className="p-4 font-mono text-slate-500">
                  {inv.dueDate}
                </td>
                <td className="p-4">
                  <span
                    className={`inline-block px-2.5 py-1 text-[10px] font-mono font-bold uppercase rounded border ${
                      inv.status === 'PAID'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : inv.status === 'OVERDUE'
                        ? 'bg-rose-100 text-rose-800 border-rose-300'
                        : 'bg-amber-100 text-amber-800 border-amber-300'
                    }`}
                  >
                    {inv.status}
                  </span>
                </td>
                <td className="p-4 text-right space-x-2">
                  {inv.status !== 'PAID' && (
                    <button
                      onClick={() => markPaid(inv)}
                      className="px-2.5 py-1 bg-[#0E0F18] text-white font-mono text-[10px] font-bold rounded hover:bg-slate-800"
                    >
                      Record Paid
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedInvoice(inv)}
                    className="p-1.5 hover:bg-slate-100 text-slate-600 rounded inline-block"
                    title="View Statement"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}

      {/* 5. INVOICE STATEMENT MODAL */}
      {selectedInvoice && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-[#0E0F18] shadow-[10px_10px_0px_#0E0F18] max-w-lg w-full p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b-2 border-[#0E0F18] pb-4">
              <div>
                <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest block">
                  FurniRoute Tax Invoice
                </span>
                <h3 className="font-display font-black text-2xl text-[#0E0F18]">
                  {selectedInvoice.invoiceNumber}
                </h3>
              </div>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="w-8 h-8 rounded border-2 border-[#0E0F18] flex items-center justify-center font-bold text-sm hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs font-mono">
              <div className="p-3 bg-[#FAF9F5] border border-black/[0.1] space-y-1">
                <span className="text-slate-400 block text-[10px]">BILLED TO</span>
                <span className="font-bold text-[#0E0F18]">{selectedInvoice.shopName}</span>
              </div>
              <div className="p-3 bg-[#FAF9F5] border border-black/[0.1] space-y-1">
                <span className="text-slate-400 block text-[10px]">BILLING PERIOD</span>
                <span className="font-bold text-[#0E0F18]">{selectedInvoice.billingMonth}</span>
              </div>
            </div>

            <div className="space-y-3 font-mono text-xs border border-black/[0.1] p-4 bg-[#FAF9F5]">
              <div className="flex justify-between py-1 border-b border-black/[0.08]">
                <span>Shared 14-ft Delivery Units ({selectedInvoice.deliveriesCount} orders @ ₹{selectedInvoice.ratePerDelivery})</span>
                <span className="font-bold">₹{selectedInvoice.subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-black/[0.08]">
                <span>GST (18% Logistics Supply)</span>
                <span className="font-bold">₹{selectedInvoice.tax.toLocaleString()}</span>
              </div>
              <div className="flex justify-between py-2 font-display font-black text-base text-[#0E0F18]">
                <span>Net Total Payable</span>
                <span>₹{selectedInvoice.totalAmount.toLocaleString()}</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-mono text-slate-500">
                Payment Status: <strong className="text-[#0E0F18]">{selectedInvoice.status}</strong>
              </span>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="px-6 py-2 bg-[#0E0F18] text-white text-xs font-bold border-2 border-[#0E0F18]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

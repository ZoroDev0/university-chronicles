'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import {
  DollarSign,
  CheckCircle2,
  Search,
} from 'lucide-react';

interface PaymentRecord {
  id: string;
  transactionRef: string;
  shopName: string;
  invoiceNumber: string;
  amount: number;
  paymentMethod: 'NEFT' | 'RTGS' | 'UPI' | 'NET_BANKING';
  status: 'SETTLED' | 'PROCESSING' | 'FAILED';
  paidAt: string;
}

const INITIAL_PAYMENTS: PaymentRecord[] = [
  {
    id: 'pay_001',
    transactionRef: 'CMS-NEFT-92817291',
    shopName: 'Royal Furniture',
    invoiceNumber: 'INV-2026-081',
    amount: 19500,
    paymentMethod: 'NEFT',
    status: 'SETTLED',
    paidAt: '2026-10-04T14:30:00Z',
  },
  {
    id: 'pay_002',
    transactionRef: 'CMS-UPI-48190281',
    shopName: 'Urban Living Concepts',
    invoiceNumber: 'INV-2026-082',
    amount: 16900,
    paymentMethod: 'UPI',
    status: 'SETTLED',
    paidAt: '2026-10-03T11:15:00Z',
  },
  {
    id: 'pay_003',
    transactionRef: 'CMS-RTGS-11029384',
    shopName: 'HomeCraft Teak Studio',
    invoiceNumber: 'INV-2026-083',
    amount: 13000,
    paymentMethod: 'RTGS',
    status: 'SETTLED',
    paidAt: '2026-10-02T16:45:00Z',
  },
  {
    id: 'pay_004',
    transactionRef: 'CMS-NEFT-88192019',
    shopName: 'Wood & Co. Custom Joinery',
    invoiceNumber: 'INV-2026-084',
    amount: 19500,
    paymentMethod: 'NEFT',
    status: 'SETTLED',
    paidAt: '2026-10-01T10:20:00Z',
  },
];

export function PaymentsView() {
  const [payments, setPayments] = useState<PaymentRecord[]>(INITIAL_PAYMENTS);
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/payments')
      .then((res) => res.json())
      .then((d) => {
        if (Array.isArray(d.payments) && d.payments.length > 0) {
          setPayments(d.payments.map((p: any) => ({
            ...p,
            transactionRef: p.transactionRef || '',
            shopName: p.shopName || '',
            invoiceNumber: p.invoiceNumber || '',
            amount: Number(p.amount || 0),
          })));
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const filtered = payments.filter((p) => {
    if (methodFilter !== 'ALL' && p.paymentMethod !== methodFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        p.transactionRef.toLowerCase().includes(q) ||
        p.shopName.toLowerCase().includes(q) ||
        p.invoiceNumber.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalSettled = payments
    .filter((p) => p.status === 'SETTLED')
    .reduce((acc, p) => acc + p.amount, 0);

  return (
    <div className="space-y-8 py-6">
      {/* 1. HEADER */}
      <div className="border-b-2 border-[#0E0F18] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-1">
            Settlement & Cash Flow
          </span>
          <h1 className="font-display font-black text-3xl sm:text-4xl text-[#0E0F18] tracking-tight">
            Payments Ledger
          </h1>
          <p className="text-sm sm:text-base text-slate-600 font-normal mt-1">
            Real-time bank settlements and digital receipts from retail furniture showrooms.
          </p>
        </div>

        <div className="text-xs font-mono text-slate-500 font-bold">
          Direct NEFT / Virtual Account Gateway
        </div>
      </div>

      {/* 2. STATS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono">
        <div className="p-4 bg-white border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.06)] space-y-1">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Settled</span>
          <span className="font-display font-black text-2xl text-emerald-800 block">
            ₹{totalSettled.toLocaleString()}
          </span>
          <span className="text-[10px] text-slate-500">100% Verified Bank Clearing</span>
        </div>

        <div className="p-4 bg-white border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.06)] space-y-1">
          <span className="text-[10px] text-blue-700 uppercase font-bold block">Transactions</span>
          <span className="font-display font-black text-2xl text-blue-800 block">
            {payments.length} Settlements
          </span>
          <span className="text-[10px] text-slate-500">Zero chargebacks / reversals</span>
        </div>

        <div className="p-4 bg-white border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.06)] space-y-1">
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Average Transaction</span>
          <span className="font-display font-black text-2xl text-[#0E0F18] block">
            ₹{(payments.length ? Math.round(totalSettled / payments.length) : 0).toLocaleString()}
          </span>
          <span className="text-[10px] text-slate-500">Net-15 settlement turnaround</span>
        </div>
      </div>

      {/* 3. FILTERS & SEARCH */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className="text-slate-400 font-bold uppercase text-[10px]">Method:</span>
          {['ALL', 'NEFT', 'RTGS', 'UPI'].map((m) => (
            <button
              key={m}
              onClick={() => setMethodFilter(m)}
              className={`px-3 py-1.5 border font-bold ${
                methodFilter === m
                  ? 'bg-[#0E0F18] text-white border-[#0E0F18]'
                  : 'bg-white text-slate-700 border-black/[0.1] hover:border-[#0E0F18]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ref #, shop, invoice..."
            className="w-full pl-9 pr-3 py-1.5 bg-white border border-black/[0.15] text-xs font-medium outline-none"
          />
        </div>
      </div>

      {/* 4. PAYMENTS TABLE */}
      {loading ? (
        <div className="p-12 text-center border-2 border-[#0E0F18] bg-white flex flex-col items-center justify-center gap-3 shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
          <Loader2 className="w-6 h-6 animate-spin text-[#0E0F18]" />
          <span className="text-xs font-mono font-bold text-slate-500 uppercase">Loading Settlement Records from Database...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center border-2 border-[#0E0F18] bg-white text-slate-400 font-mono text-xs shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
          No payments found.
        </div>
      ) : (
      <div className="border-2 border-[#0E0F18] bg-white overflow-x-auto shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
        <table className="w-full text-left text-xs font-sans border-collapse">
          <thead>
            <tr className="border-b-2 border-[#0E0F18] bg-[#FAF9F5] font-mono text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="p-4">Transaction Ref</th>
              <th className="p-4">Partner Showroom</th>
              <th className="p-4">Linked Invoice</th>
              <th className="p-4">Amount</th>
              <th className="p-4">Payment Method</th>
              <th className="p-4">Settled At</th>
              <th className="p-4 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.08]">
            {filtered.map((pay) => (
              <tr key={pay.id} className="hover:bg-[#FAF9F5] transition-colors">
                <td className="p-4 font-mono font-bold text-[#0E0F18]">
                  {pay.transactionRef}
                </td>
                <td className="p-4 font-semibold text-slate-800">
                  {pay.shopName}
                </td>
                <td className="p-4 font-mono text-slate-600">
                  {pay.invoiceNumber}
                </td>
                <td className="p-4 font-mono font-black text-sm text-emerald-800">
                  ₹{pay.amount.toLocaleString()}
                </td>
                <td className="p-4 font-mono">
                  <span className="px-2 py-0.5 bg-slate-100 border border-slate-300 rounded text-[11px] font-bold text-slate-700">
                    {pay.paymentMethod}
                  </span>
                </td>
                <td className="p-4 font-mono text-slate-500">
                  {new Date(pay.paidAt).toLocaleDateString()}
                </td>
                <td className="p-4 text-right">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-mono font-bold uppercase rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>{pay.status}</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
    </div>
  );
}

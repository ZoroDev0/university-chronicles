'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Truck, Plus, Package, CheckCircle2, ShieldCheck, X, FileText, ArrowRight } from 'lucide-react';

import { Order, FurnitureSize, DeliveryWindow } from '../../lib/db/schema';
import { useAuth } from '../../lib/auth/session';

export function ShopPortalView() {
  const { user } = useAuth();
  const shopId = user?.shopId || 'shp_royal';
  const [shop, setShop] = useState<any>({ id: shopId, name: 'Royal Furniture Gallery', cluster: 'Turbhe MIDC' });
  const [orders, setOrders] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [pods, setPods] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [shopsRes, ordersRes, finRes, podsRes] = await Promise.all([
        fetch('/api/shops').then((r) => r.json()),
        fetch('/api/orders').then((r) => r.json()),
        fetch('/api/finance').then((r) => r.json()),
        fetch('/api/deliveries/pod').then((r) => r.json()),
      ]);

      if (Array.isArray(podsRes.pods)) {
        setPods(podsRes.pods);
      }

      if (shopsRes.shops && shopsRes.shops.length > 0) {
        const found = shopsRes.shops.find((s: any) => s.id === shopId) || shopsRes.shops[0];
        setShop(found);
      }

      if (ordersRes.orders) {
        setOrders(ordersRes.orders.map((o: any) => ({
          ...o,
          orderNumber: o.trackingCode || o.id,
          destinationArea: o.destinationArea || 'Kharghar',
          items: Array.isArray(o.items) ? o.items : [],
        })));
      }

      if (finRes.invoices) {
        setInvoices(finRes.invoices);
      }
    } catch (err) {
      console.error('Error loading shop portal data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [shopId]);

  // New Delivery Form State
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [destinationArea, setDestinationArea] = useState('Kharghar');
  const [destinationAddress, setDestinationAddress] = useState('');
  const [itemName, setItemName] = useState('');
  const [size, setSize] = useState<FurnitureSize>('MEDIUM');
  const [deliveryWindow, setDeliveryWindow] = useState<DeliveryWindow>('MORNING_9_1');
  const [preferredDate, setPreferredDate] = useState('2026-10-06');
  const [specialInstructions, setSpecialInstructions] = useState('');

  const handleBookDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !customerPhone || !destinationAddress || !itemName) {
      alert('Please fill out all required delivery fields.');
      return;
    }

    const units = size === 'LARGE' ? 2 : 1;
    let newOrder: any;
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopId: shop.id,
          shopName: shop.name,
          customerName,
          customerPhone,
          deliveryAddress: destinationAddress,
          destinationArea,
          deliveryWindow,
          items: [{ name: itemName, size, units, fragile: false }],
          totalUnits: units,
          notes: [preferredDate && `Preferred date: ${preferredDate}`, specialInstructions].filter(Boolean).join(' · ') || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.order) throw new Error(data.error || 'Could not book the delivery.');
      newOrder = data.order;
    } catch (err: any) {
      alert(err.message || 'Could not book the delivery.');
      return;
    }

    await loadData();
    setIsModalOpen(false);
    // Reset form
    setCustomerName('');
    setCustomerPhone('');
    setDestinationAddress('');
    setItemName('');
    setSpecialInstructions('');
    alert(`Order ${newOrder.tracking_code} successfully booked and staged into the FurniRoute pool!`);
  };

  const activeDeliveries = orders.filter((o) => ['POOLED', 'ROUTE_ASSIGNED', 'OUT_FOR_DELIVERY'].includes(o.status));
  const completedDeliveries = orders.filter((o) => o.status === 'DELIVERED');

  return (
    <div className="space-y-12 py-8">
      {/* Header */}
      <div className="border-b-2 border-[#0E0F18] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-1">
            Retailer Dispatch Suite · {shop.cluster}
          </span>
          <h1 className="font-display font-black text-4xl sm:text-5xl text-[#0E0F18] tracking-tight">
            {shop.name}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 font-normal mt-1">
            Flat ₹650 per delivery order · Zero dedicated tempo hiring fees.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-6 py-3 bg-[#0E0F18] text-white font-extrabold text-xs uppercase tracking-wider border-2 border-[#0E0F18] shadow-[3px_3px_0px_rgba(14,15,24,0.15)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-2 self-start md:self-auto"
        >
          <Plus className="w-4 h-4 text-emerald-400" />
          <span>+ New Delivery</span>
        </button>
      </div>

      {/* Showroom Metrics (Section 16 in Prompt) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 border-b border-black/[0.08] pb-10">
        <div className="space-y-1">
          <span className="text-xs font-mono uppercase text-slate-400 font-bold block">ACTIVE DELIVERIES</span>
          <span className="font-display font-black text-4xl sm:text-5xl text-[#0E0F18] block tracking-tight">
            {activeDeliveries.length}
          </span>
          <span className="text-xs text-slate-500 font-medium">In transit or staged</span>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-mono uppercase text-slate-400 font-bold block">TODAY'S RUNS</span>
          <span className="font-display font-black text-4xl sm:text-5xl text-[#0E0F18] block tracking-tight">
            4
          </span>
          <span className="text-xs text-slate-500 font-medium">Sion-Panvel corridor</span>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-mono uppercase text-slate-400 font-bold block">COMPLETED DELIVERIES</span>
          <span className="font-display font-black text-4xl sm:text-5xl text-emerald-700 block tracking-tight">
            {completedDeliveries.length + 84}
          </span>
          <span className="text-xs text-slate-500 font-medium">With digital POD sign-off</span>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-mono uppercase text-slate-400 font-bold block">MONTHLY SPEND</span>
          <span className="font-display font-black text-4xl sm:text-5xl text-[#0E0F18] block tracking-tight">
            ₹{shop.totalMonthlySpend}
          </span>
          <span className="text-xs text-emerald-700 font-bold font-mono">Saved ₹32,000 vs tempos</span>
        </div>
      </div>

      {/* Showroom Active Orders Table */}
      <div className="space-y-4">
        <h2 className="font-display font-black text-2xl text-[#0E0F18]">
          Current Deliveries ({orders.length})
        </h2>

        <div className="border-2 border-[#0E0F18] bg-white divide-y divide-black/[0.08] shadow-[4px_4px_0px_rgba(14,15,24,0.06)] overflow-x-auto">
          <table className="w-full text-left text-xs font-sans border-collapse">
            <thead>
              <tr className="border-b-2 border-[#0E0F18] bg-[#FAF9F5] font-mono text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="p-4">Order Number</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Destination</th>
                <th className="p-4">Furniture Items</th>
                <th className="p-4">Time Window</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Tracking</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.08]">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-[#FAF9F5] transition-colors">
                  <td className="p-4 font-mono font-bold text-[#0E0F18]">
                    {order.orderNumber}
                  </td>
                  <td className="p-4 font-bold text-slate-800">
                    {order.customerName}
                  </td>
                  <td className="p-4 font-mono text-slate-600">
                    {order.destinationArea}
                  </td>
                  <td className="p-4 font-medium text-slate-800">
                    {order.items.map((i) => i.name).join(', ')}
                  </td>
                  <td className="p-4 font-mono text-slate-500">
                    {order.deliveryWindow === 'MORNING_9_1' ? 'Morning 9-1' : 'Afternoon 2-6'}
                  </td>
                  <td className="p-4">
                    <span
                      className={`inline-block px-2.5 py-1 text-[10px] font-mono font-bold uppercase rounded border ${
                        order.status === 'DELIVERED'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : order.status === 'OUT_FOR_DELIVERY'
                          ? 'bg-blue-50 text-blue-800 border-blue-300'
                          : 'bg-amber-50 text-amber-800 border-amber-300'
                      }`}
                    >
                      {order.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <Link
                      href={`/track/${order.trackingCode}`}
                      target="_blank"
                      className="text-xs font-mono font-bold text-slate-600 hover:text-[#0E0F18] underline"
                    >
                      {order.trackingCode} ↗
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Proof of Delivery Gallery */}
      <div className="space-y-4 pt-6">
        <h2 className="font-display font-black text-2xl text-[#0E0F18]">
          Proof of Delivery Archive
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {pods.map((pod) => (
            <div key={pod.id} className="p-6 bg-white border-2 border-[#0E0F18] space-y-4">
              <div className="flex items-center justify-between border-b border-black/[0.08] pb-3">
                <span className="font-mono text-xs font-bold text-[#0E0F18]">Order #{pod.orderNumber}</span>
                <span className="text-xs text-slate-500 font-mono">{new Date(pod.deliveredAt).toLocaleDateString()}</span>
              </div>

              <div className="aspect-video w-full bg-slate-100 border border-black/[0.1] rounded overflow-hidden">
                <img
                  src={pod.photoEvidenceUrl}
                  alt="POD Unboxing"
                  className="w-full h-full object-cover"
                />
              </div>

              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                "{pod.itemConditionNotes}"
              </p>

              <div className="pt-2 border-t border-black/[0.06] flex items-center justify-between text-xs font-mono text-slate-500">
                <span>Signed: <strong className="text-[#0E0F18]">{pod.recipientName}</strong></span>
                <span>Verified by: {pod.verifiedByDriverName}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* BOOK NEW DELIVERY MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border-2 border-[#0E0F18] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-8 sm:p-10 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b-2 border-[#0E0F18] pb-4">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-widest text-slate-400 font-bold block">
                  Book Delivery Run
                </span>
                <h3 className="font-display font-black text-2xl text-[#0E0F18]">
                  New Showroom Delivery
                </h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-1 hover:opacity-70">
                <X className="w-6 h-6 text-[#0E0F18]" />
              </button>
            </div>

            <form onSubmit={handleBookDelivery} className="space-y-4 text-xs font-mono">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-600 block">Customer Full Name *</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Ramesh Tendulkar"
                    className="w-full px-3 py-2 bg-[#FAF9F5] border border-black/[0.2] font-sans font-medium text-sm outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-600 block">Customer Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98200 00000"
                    className="w-full px-3 py-2 bg-[#FAF9F5] border border-black/[0.2] font-sans font-medium text-sm outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-600 block">Corridor Destination Area *</label>
                  <select
                    value={destinationArea}
                    onChange={(e) => setDestinationArea(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF9F5] border border-black/[0.2] font-sans font-medium text-sm outline-none"
                  >
                    <option value="Kharghar">Kharghar (Sector 1 to 35)</option>
                    <option value="Belapur">CBD Belapur</option>
                    <option value="Seawoods">Seawoods West / NRI Complex</option>
                    <option value="Nerul">Nerul / Palm Beach</option>
                    <option value="Panvel">Panvel City</option>
                    <option value="Vashi">Vashi</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-600 block">Delivery Time Window *</label>
                  <select
                    value={deliveryWindow}
                    onChange={(e) => setDeliveryWindow(e.target.value as DeliveryWindow)}
                    className="w-full px-3 py-2 bg-[#FAF9F5] border border-black/[0.2] font-sans font-medium text-sm outline-none"
                  >
                    <option value="MORNING_9_1">Morning (9:00 AM – 1:00 PM)</option>
                    <option value="AFTERNOON_2_6">Afternoon (2:00 PM – 6:00 PM)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-600 block">Complete Street Address *</label>
                <textarea
                  required
                  rows={2}
                  value={destinationAddress}
                  onChange={(e) => setDestinationAddress(e.target.value)}
                  placeholder="Flat number, building, street, landmark, pincode"
                  className="w-full px-3 py-2 bg-[#FAF9F5] border border-black/[0.2] font-sans font-medium text-sm outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-600 block">Furniture Item Description *</label>
                  <input
                    type="text"
                    required
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="e.g. 3-Seater Chesterfield Sofa"
                    className="w-full px-3 py-2 bg-[#FAF9F5] border border-black/[0.2] font-sans font-medium text-sm outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-600 block">Unit Size Category</label>
                  <select
                    value={size}
                    onChange={(e) => setSize(e.target.value as FurnitureSize)}
                    className="w-full px-3 py-2 bg-[#FAF9F5] border border-black/[0.2] font-sans font-medium text-sm outline-none"
                  >
                    <option value="MEDIUM">MEDIUM (1 Capacity Unit · Standard)</option>
                    <option value="LARGE">LARGE (2 Capacity Units · King Bed / Sectional)</option>
                    <option value="SMALL">SMALL (0.5 Unit · Coffee table / Accent chair)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-600 block">Special Delivery Notes</label>
                <input
                  type="text"
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="e.g. Call 30 mins before arrival. 4th floor freight lift available."
                  className="w-full px-3 py-2 bg-[#FAF9F5] border border-black/[0.2] font-sans font-medium text-sm outline-none"
                />
              </div>

              <div className="p-4 bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold space-y-0.5">
                <div>Flat Retailer Fee: ₹650 / order · Zero hidden surcharges.</div>
                <div>Includes 14-ft container transport + 2 certified movers for inside-room placement.</div>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 border border-black/[0.2] font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-7 py-2.5 bg-[#0E0F18] text-white font-extrabold border-2 border-[#0E0F18] shadow-[3px_3px_0px_#0E0F18] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5"
                >
                  Book Delivery (₹650)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

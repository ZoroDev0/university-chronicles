'use client';

import React, { useState } from 'react';
import { useFurniRoute } from '../context/FurniRouteContext';
import { OrderSize, DeliveryWindow, Corridor } from '../lib/types';
import { PARTICIPATING_SHOPS } from '../lib/mockData';
import { AREA_METADATA } from '../lib/consolidationEngine';
import { CustomerValueCallout } from './CustomerValueCallout';
import { formatCurrency } from '../lib/utils';
import {
  Store,
  PlusCircle,
  CheckCircle2,
  Package,
} from 'lucide-react';

interface ShopPortalViewProps {
  onNavigateTab: (tab: string) => void;
}

export function ShopPortalView({ onNavigateTab }: ShopPortalViewProps) {
  const {
    orders,
    addOrder,
    activeShopId,
    setActiveShopId,
    shopPrice,
  } = useFurniRoute();

  const activeShop = PARTICIPATING_SHOPS.find((s) => s.id === activeShopId) || PARTICIPATING_SHOPS[0];

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [area, setArea] = useState('Kharghar');
  const [orderSize, setOrderSize] = useState<OrderSize>('Medium');
  const [itemDescription, setItemDescription] = useState('Teak Wood 3-Seater Sofa');
  const [orderValue, setOrderValue] = useState(28000);
  const [preferredWindow, setPreferredWindow] = useState<DeliveryWindow>('Afternoon (2 PM - 6 PM)');
  const [orderReadyDate, setOrderReadyDate] = useState('Today');
  const [readyTime, setReadyTime] = useState('12:00 PM');
  const [specialInstructions, setSpecialInstructions] = useState('Elevator available. Please unbox in living room.');

  const [lastCreatedOrderId, setLastCreatedOrderId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !customerPhone || !deliveryAddress) {
      alert('Please fill in customer name, phone number, and delivery address.');
      return;
    }

    const corridor: Corridor = AREA_METADATA[area]?.corridor || 'Navi Mumbai South';

    const created = addOrder({
      shopName: activeShop.name,
      shopContact: '+91 98203 11223',
      customerName,
      customerPhone,
      deliveryAddress,
      area,
      corridor,
      orderSize,
      itemDescription,
      orderValue: Number(orderValue) || 25000,
      preferredWindow,
      orderReadyDate,
      readyTime,
      specialInstructions,
      deliveryFee: shopPrice,
    });

    setLastCreatedOrderId(created.id);
    setCustomerName('');
    setCustomerPhone('');
    setDeliveryAddress('');
  };

  const shopOrders = orders.filter((o) => o.shopName === activeShop.name);
  const totalSavedByShop = shopOrders.length * (1500 - shopPrice);

  return (
    <div className="space-y-6">
      <CustomerValueCallout
        headline="Why Furniture Retailers Choose FurniRoute"
        subtext="Stop paying ₹1,500 - ₹2,000 for private tempos to deliver a single dining set or couch. With FurniRoute, you pay a flat ₹650 per delivery, enjoy digital proof-of-delivery photos, and eliminate customer delivery complaints."
        metric="Save ₹850 / Order"
        badge="RETAILER VALUE PROPOSITION"
        variant="amber"
      />

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Active Retailer Account
                </span>
              </div>
              <select
                value={activeShopId}
                onChange={(e) => setActiveShopId(e.target.value)}
                className="text-lg font-black text-slate-900 dark:text-white bg-transparent border-b border-dashed border-slate-400 focus:outline-none cursor-pointer"
              >
                {PARTICIPATING_SHOPS.map((s) => (
                  <option key={s.id} value={s.id} className="text-slate-900">
                    {s.name} ({s.location})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <span className="text-xs text-slate-500 block">Deliveries with FurniRoute</span>
              <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                {shopOrders.length} bookings
              </span>
            </div>
            <div className="h-8 w-px bg-slate-200 dark:bg-slate-700" />
            <div className="text-right">
              <span className="text-xs text-slate-500 block">Cumulative Delivery Savings</span>
              <span className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(totalSavedByShop)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {lastCreatedOrderId && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 border border-emerald-500/40 text-white shadow-xl animate-in zoom-in-95 duration-200">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="w-5 h-5" />
                <span className="text-xs font-extrabold uppercase tracking-wider">
                  Order Successfully Added to Pool!
                </span>
              </div>
              <h3 className="text-lg font-black">
                Booking ID: <span className="text-emerald-400 font-mono">{lastCreatedOrderId}</span>
              </h3>
              <p className="text-xs text-slate-300">
                Delivery fee charged: <strong>₹{shopPrice}</strong> (vs ₹1,500 dedicated tempo) — You just saved <strong className="text-emerald-300">₹{1500 - shopPrice}</strong> on this delivery!
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => onNavigateTab('orders')}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md transition"
              >
                Track in Order Pool
              </button>
              <button
                onClick={() => setLastCreatedOrderId(null)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-5">
            <div className="flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-emerald-500" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Book a Delivery in FurniRoute Pool
              </h3>
            </div>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-full border border-emerald-500/30">
              Fixed Pool Rate: ₹{shopPrice} / order
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Vikram Singhania"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Customer Phone *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. +91 98200 12345"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Delivery Area (Destination Cluster) *
                </label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <optgroup label="Navi Mumbai South Corridor">
                    <option value="Kharghar">Kharghar</option>
                    <option value="Belapur">Belapur</option>
                    <option value="Seawoods">Seawoods</option>
                    <option value="Nerul">Nerul</option>
                    <option value="Sanpada">Sanpada</option>
                  </optgroup>
                  <optgroup label="Extended Panvel Hub">
                    <option value="Panvel">Panvel</option>
                    <option value="Kamothe">Kamothe</option>
                    <option value="Kalamboli">Kalamboli</option>
                  </optgroup>
                  <optgroup label="Navi Mumbai North">
                    <option value="Vashi">Vashi</option>
                    <option value="Kopar Khairane">Kopar Khairane</option>
                    <option value="Ghansoli">Ghansoli</option>
                    <option value="Airoli">Airoli</option>
                  </optgroup>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Delivery Time Window *
                </label>
                <select
                  value={preferredWindow}
                  onChange={(e) => setPreferredWindow(e.target.value as DeliveryWindow)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Morning (9 AM - 1 PM)">Morning (9 AM - 1 PM)</option>
                  <option value="Afternoon (2 PM - 6 PM)">Afternoon (2 PM - 6 PM)</option>
                  <option value="Evening (6 PM - 9 PM)">Evening (6 PM - 9 PM)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Full Delivery Street Address *
              </label>
              <textarea
                required
                rows={2}
                placeholder="e.g. Flat 502, Orchid Heights, Sector 19, Kharghar"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Order Size *
                </label>
                <select
                  value={orderSize}
                  onChange={(e) => setOrderSize(e.target.value as OrderSize)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Small">Small (Coffee table / Chair - 0.5 unit)</option>
                  <option value="Medium">Medium (3-Seater Sofa / Bed - 1 unit)</option>
                  <option value="Large">Large (Dining 6-set / Wardrobe - 2 units)</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Ready Date *
                </label>
                <input
                  type="text"
                  value={orderReadyDate}
                  onChange={(e) => setOrderReadyDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Furniture Item Description
                </label>
                <input
                  type="text"
                  value={itemDescription}
                  onChange={(e) => setItemDescription(e.target.value)}
                  placeholder="e.g. 3-Seater Recliner Couch"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Special Delivery Instructions (Handling / Stairs / Phone)
              </label>
              <input
                type="text"
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder="e.g. Call before arrival; 4th floor service elevator available"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="text-xs text-slate-500">
                Medium orders count as 1 unit towards the 8-order truck capacity pool.
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl font-extrabold text-xs bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/25 transition active:scale-95"
              >
                Submit Booking Request (₹{shopPrice})
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-indigo-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  My Orders ({activeShop.name})
                </h3>
              </div>
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                {shopOrders.length} active
              </span>
            </div>

            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {shopOrders.length === 0 ? (
                <p className="text-slate-400 text-xs py-6 text-center">
                  No orders placed yet for this shop. Book a delivery on the left!
                </p>
              ) : (
                shopOrders.map((order) => (
                  <div
                    key={order.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {order.id}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          order.status === 'Delivered'
                            ? 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300'
                            : order.status === 'Out for Delivery'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                            : 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>

                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      {order.customerName} · <span className="text-emerald-600 dark:text-emerald-400">{order.area}</span>
                    </p>
                    <p className="text-slate-500 text-[11px] truncate">
                      📦 {order.itemDescription}
                    </p>

                    <div className="pt-2 border-t border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Window: {order.preferredWindow.split(' ')[0]}</span>
                      {order.routeId ? (
                        <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                          Route {order.routeId}
                        </span>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-400">In Pool</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
            Shops receive instant SMS & WhatsApp tracking links when vehicle is dispatched.
          </div>
        </div>
      </div>
    </div>
  );
}


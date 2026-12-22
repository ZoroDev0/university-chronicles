'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Truck, User, ShieldCheck, Phone, CheckCircle2 } from 'lucide-react';


export function FleetView() {
  const [activeSection, setActiveSection] = useState<'vehicles' | 'drivers'>('vehicles');
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFleet() {
      setLoading(true);
      try {
        const [vRes, dRes] = await Promise.all([
          fetch('/api/vehicles').then((r) => r.json()),
          fetch('/api/drivers').then((r) => r.json()),
        ]);

        if (vRes.vehicles) {
          setVehicles(vRes.vehicles.map((v: any) => ({
            ...v,
            code: v.code || v.plateNumber,
            registrationNumber: v.plateNumber,
            vehicleType: v.type || '14ft_container',
            dailyOperatingCost: Number(v.fixedDailyCost || 3200),
          })));
        }

        if (dRes.drivers) {
          setDrivers(dRes.drivers.map((d: any) => ({
            ...d,
            rating: Number(d.rating || 4.9),
            deliveriesCompletedCount: Number(d.deliveriesCompletedCount || d.totalCompletedRoutes || 0),
          })));
        }
      } catch (err) {
        console.error('Error loading fleet:', err);
      } finally {
        setLoading(false);
      }
    }

    loadFleet();
  }, []);

  return (
    <div className="space-y-12 py-8">
      {/* Header */}
      <div className="border-b-2 border-[#0E0F18] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-1">
            Fleet & Personnel Management
          </span>
          <h1 className="font-display font-black text-4xl sm:text-5xl text-[#0E0F18] tracking-tight">
            Vehicles & Drivers
          </h1>
          <p className="text-base sm:text-lg text-slate-600 font-normal mt-1">
            Dedicated 14-ft container fleet and certified white-glove handling crew.
          </p>
        </div>

        {/* Section Switcher */}
        <div className="flex border-2 border-[#0E0F18]">
          <button
            onClick={() => setActiveSection('vehicles')}
            className={`px-6 py-2.5 font-bold text-xs uppercase tracking-wider transition-all ${
              activeSection === 'vehicles' ? 'bg-[#0E0F18] text-white' : 'bg-white text-[#12151A]'
            }`}
          >
            Vehicles ({vehicles.length})
          </button>
          <button
            onClick={() => setActiveSection('drivers')}
            className={`px-6 py-2.5 font-bold text-xs uppercase tracking-wider transition-all border-l-2 border-[#0E0F18] ${
              activeSection === 'drivers' ? 'bg-[#0E0F18] text-white' : 'bg-white text-[#12151A]'
            }`}
          >
            Drivers ({drivers.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center border-2 border-[#0E0F18] bg-white flex flex-col items-center justify-center gap-3 shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
          <Loader2 className="w-6 h-6 animate-spin text-[#0E0F18]" />
          <span className="text-xs font-mono font-bold text-slate-500 uppercase">Loading Fleet & Driver Telemetry from Database...</span>
        </div>
      ) : activeSection === 'vehicles' ? (
        /* Large Editorial Vehicle Rows (Section 12 in Prompt) */
        <div className="border-2 border-[#0E0F18] bg-white divide-y-2 divide-[#0E0F18] shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
          {vehicles.map((veh) => (
            <div key={veh.id} className="p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-3 space-y-1">
                <span className="text-xs font-mono font-bold text-emerald-800 uppercase block">
                  {veh.vehicleType.replace(/_/g, ' ')}
                </span>
                <h3 className="font-display font-black text-3xl text-[#0E0F18]">
                  {veh.code}
                </h3>
                <p className="text-xs font-mono text-slate-500 font-bold">
                  {veh.registrationNumber}
                </p>
              </div>

              <div className="lg:col-span-3 space-y-1">
                <span className="text-xs font-mono uppercase text-slate-400 font-bold block">Assigned Driver</span>
                <span className="font-display font-extrabold text-xl text-[#0E0F18] block">
                  {veh.driverName || 'Depot Reserve Crew'}
                </span>
                <span className="text-xs text-slate-500">2 trained movers permanently paired</span>
              </div>

              <div className="lg:col-span-3 space-y-1 text-xs font-mono text-slate-600">
                <span className="uppercase text-slate-400 font-bold block">Operating Parameters</span>
                <div>Max Capacity: <strong className="text-[#0E0F18]">8 Medium Units</strong></div>
                <div>Fixed Daily Cost: <strong className="text-[#0E0F18]">₹{veh.dailyOperatingCost}</strong></div>
              </div>

              <div className="lg:col-span-3 text-right">
                <span
                  className={`inline-block px-3 py-1 text-xs font-mono font-extrabold border ${
                    veh.status === 'ACTIVE'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-slate-100 text-slate-700 border-slate-300'
                  }`}
                >
                  {veh.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Large Editorial Driver Rows (Section 13 in Prompt) */
        <div className="border-2 border-[#0E0F18] bg-white divide-y-2 divide-[#0E0F18] shadow-[4px_4px_0px_rgba(14,15,24,0.06)]">
          {drivers.map((drv) => (
            <div key={drv.id} className="p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-3 space-y-1">
                <span className="text-xs font-mono font-bold text-slate-400 uppercase block">
                  Lead Certified Driver
                </span>
                <h3 className="font-display font-black text-2xl text-[#0E0F18]">
                  {drv.name}
                </h3>
                <p className="text-xs font-mono text-slate-500">
                  {drv.phone} · Lic: {drv.licenseNumber}
                </p>
              </div>

              <div className="lg:col-span-3 space-y-1">
                <span className="text-xs font-mono uppercase text-slate-400 font-bold block">Assigned Truck</span>
                <span className="font-display font-extrabold text-xl text-[#0E0F18] block">
                  {drv.assignedVehicleCode || 'On Rotation'}
                </span>
                <span className="text-xs text-slate-500">Sion-Panvel Highway Spine</span>
              </div>

              <div className="lg:col-span-3 space-y-1 text-xs font-mono text-slate-600">
                <span className="uppercase text-slate-400 font-bold block">Performance</span>
                <div>Completed Drops: <strong className="text-[#0E0F18]">{drv.deliveriesCompletedCount}</strong></div>
                <div>Customer Rating: <strong className="text-emerald-700">★ {drv.rating} / 5.0</strong></div>
              </div>

              <div className="lg:col-span-3 text-right">
                <span
                  className={`inline-block px-3 py-1 text-xs font-mono font-extrabold border ${
                    drv.status === 'IN_TRANSIT'
                      ? 'bg-blue-50 text-blue-800 border-blue-300'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  }`}
                >
                  {drv.status.replace(/_/g, ' ')}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

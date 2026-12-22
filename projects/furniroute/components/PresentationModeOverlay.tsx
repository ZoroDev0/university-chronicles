'use client';

import React, { useEffect } from 'react';
import { useFurniRoute } from '../context/FurniRouteContext';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';

interface SlideContent {
  id: number;
  category: string;
  title: string;
  subtitle: string;
  content: React.ReactNode;
  navTabTarget?: string;
}

interface PresentationModeOverlayProps {
  onNavigateTab: (tab: string) => void;
}

export function PresentationModeOverlay({ onNavigateTab }: PresentationModeOverlayProps) {
  const {
    isPresentationOpen,
    setIsPresentationOpen,
    currentSlideIndex,
    setCurrentSlideIndex,
    dashboardMetrics,
  } = useFurniRoute();

  const slides: SlideContent[] = [
    {
      id: 1,
      category: '1. The Problem',
      title: 'The Inefficiency of Solo Furniture Delivery',
      subtitle: 'Why small furniture retailers lose money on every delivery trip',
      navTabTarget: 'gtm-hub',
      content: (
        <div className="space-y-6">
          <p className="text-base text-slate-300 leading-relaxed">
            Local independent furniture shops sell heavy items (sofas, beds, dining sets). But because they lack dedicated delivery fleets, they hire on-demand tempos on an ad-hoc basis for every single customer order.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-rose-950/40 border border-rose-500/30 space-y-2">
              <span className="text-xs font-bold text-rose-400 uppercase">High Freight Cost</span>
              <h4 className="text-2xl font-black text-white">₹1,500 - ₹2,000</h4>
              <p className="text-xs text-slate-300">
                Charged by on-demand tempos for a single delivery trip, consuming 5–8% of gross product margin.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-rose-950/40 border border-rose-500/30 space-y-2">
              <span className="text-xs font-bold text-rose-400 uppercase">Wasted Capacity</span>
              <h4 className="text-2xl font-black text-white">75% Empty</h4>
              <p className="text-xs text-slate-300">
                Most tempos run half-empty on delivery, and 100% empty on return deadhead journeys.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-rose-950/40 border border-rose-500/30 space-y-2">
              <span className="text-xs font-bold text-rose-400 uppercase">Coordination Chaos</span>
              <h4 className="text-2xl font-black text-white">1.5 hrs / day</h4>
              <p className="text-xs text-slate-300">
                Shop owners spend hours negotiating with drivers, tracking late deliveries, and settling scratch claims.
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 2,
      category: '2. Target Customer',
      title: 'Defining the Ideal Customer Profile (ICP)',
      subtitle: 'Focused on high-density retail furniture clusters',
      navTabTarget: 'gtm-hub',
      content: (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 rounded-2xl bg-slate-850 border border-slate-700 space-y-3">
              <h4 className="text-lg font-bold text-emerald-400">Target Segment: Furniture Retailers</h4>
              <ul className="space-y-2 text-sm text-slate-300">
                <li>• Independent showrooms & carpentry studios</li>
                <li>• Delivering 15–40 orders per month locally</li>
                <li>• Clustered in known furniture hubs (e.g. Turbhe MIDC, Oshiwara, Kirti Nagar)</li>
                <li>• Delivering to residential hubs (Kharghar, Belapur, Nerul, Seawoods)</li>
              </ul>
            </div>

            <div className="p-5 rounded-2xl bg-slate-850 border border-slate-700 space-y-3">
              <h4 className="text-lg font-bold text-indigo-400">Merchant Value Proposition</h4>
              <ul className="space-y-2 text-sm text-slate-300">
                <li>• <strong>Cost Savings:</strong> Flat ₹650 vs ₹1,500 dedicated tempo.</li>
                <li>• <strong>Scheduled Windows:</strong> Morning & Afternoon departure reliability.</li>
                <li>• <strong>Zero Damage Anxiety:</strong> Trained 2-person handling crew + protective blankets.</li>
                <li>• <strong>Digital Proof:</strong> Instant photo and signature verification on phone.</li>
              </ul>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 3,
      category: '3. Order Pool',
      title: 'Aggregating Retail Demand into a Shared Pool',
      subtitle: 'Shops book online; orders enter the regional consolidation queue',
      navTabTarget: 'orders',
      content: (
        <div className="space-y-6">
          <p className="text-base text-slate-300 leading-relaxed">
            Instead of each shop hiring their own tempo, orders from 5–10 stores enter FurniRoute's digital pool with delivery destination, item size, and readiness times.
          </p>
          <div className="p-5 rounded-2xl bg-slate-850 border border-slate-700 flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <span className="text-xs font-bold uppercase text-slate-400">Order Pool Live State</span>
              <h4 className="text-3xl font-black text-white mt-1">18 Dispatch Requests</h4>
              <p className="text-xs text-emerald-400 font-semibold mt-1">
                Aggregated from Sharma Timber, Royal Oak, Urban Teak & more
              </p>
            </div>
            <div className="flex gap-4">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-center">
                <span className="text-xs text-slate-400 block">Navi Mumbai South</span>
                <span className="text-xl font-black text-white">10 Orders</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-center">
                <span className="text-xs text-slate-400 block">Extended Panvel</span>
                <span className="text-xl font-black text-white">4 Orders</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-center">
                <span className="text-xs text-slate-400 block">Navi Mumbai North</span>
                <span className="text-xl font-black text-white">4 Orders</span>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 4,
      category: '4. Smart Consolidation',
      title: 'Algorithmic Corridor & Capacity Clustering',
      subtitle: 'Not just capacity: proximity, delivery windows, readiness, and 8-order limit',
      navTabTarget: 'dashboard',
      content: (
        <div className="space-y-6">
          <p className="text-base text-slate-300 leading-relaxed">
            FurniRoute never consolidates orders blindly. The engine matches 4 key dimensions:
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="p-4 rounded-xl bg-slate-850 border border-slate-700 space-y-1">
              <span className="font-bold text-emerald-400 uppercase text-[10px]">Factor 1</span>
              <h5 className="font-bold text-white text-sm">Destination Proximity</h5>
              <p className="text-slate-400">Clusters adjacent hubs along single highway spines (e.g. Kharghar → Belapur → Nerul).</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-850 border border-slate-700 space-y-1">
              <span className="font-bold text-emerald-400 uppercase text-[10px]">Factor 2</span>
              <h5 className="font-bold text-white text-sm">Delivery Window</h5>
              <p className="text-slate-400">Groups Morning (9am–1pm) vs Afternoon (2pm–6pm) slots.</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-850 border border-slate-700 space-y-1">
              <span className="font-bold text-emerald-400 uppercase text-[10px]">Factor 3</span>
              <h5 className="font-bold text-white text-sm">Order Readiness</h5>
              <p className="text-slate-400">Ensures furniture is manufactured, unboxed, and staged at shop.</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-850 border border-slate-700 space-y-1">
              <span className="font-bold text-emerald-400 uppercase text-[10px]">Factor 4</span>
              <h5 className="font-bold text-white text-sm">Vehicle Capacity Limit</h5>
              <p className="text-slate-400">Strictly caps at 8 medium orders. 9th+ order automatically queued to Next Route.</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 5,
      category: '5. Route Planning',
      title: 'Sequential Multi-Stop Route Visualization',
      subtitle: 'Depot → Optimized Sequential Stops → Return to Depot',
      navTabTarget: 'routes',
      content: (
        <div className="space-y-6">
          <p className="text-base text-slate-300 leading-relaxed">
            Consolidated orders are arranged in a milk-run stop sequence to avoid backtracking. Vehicle assigned: 14-ft container truck (FR-V001).
          </p>
          <div className="p-5 rounded-2xl bg-slate-850 border border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-bold text-white">Central Hub (Turbhe)</span>
            <span className="text-emerald-400 font-bold">→</span>
            <span className="font-bold text-white">Stop 1: Kharghar</span>
            <span className="text-emerald-400 font-bold">→</span>
            <span className="font-bold text-white">Stop 2: Belapur</span>
            <span className="text-emerald-400 font-bold">→</span>
            <span className="font-bold text-white">Stop 3: Seawoods</span>
            <span className="text-emerald-400 font-bold">→</span>
            <span className="font-bold text-white">Stop 4: Nerul</span>
            <span className="text-emerald-400 font-bold">→</span>
            <span className="font-bold text-white">Return to Hub</span>
          </div>
          <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-xs text-emerald-300">
            6 nearby orders consolidated → 75% capacity utilization → Operating cost drops to ₹533.33/order.
          </div>
        </div>
      ),
    },
    {
      id: 6,
      category: '6. Unit Economics',
      title: 'Vehicle Cost & Capacity Utilization Formula',
      subtitle: 'Fixed Truck Cost = ₹3,200/day · Capacity = 8 Medium Orders',
      navTabTarget: 'analytics',
      content: (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="p-4 rounded-xl bg-slate-850 border border-slate-700">
              <span className="text-xs text-slate-400 block">2 Orders (25% Util)</span>
              <span className="text-xl font-bold text-rose-400 mt-1 block">₹1,600 / order</span>
              <span className="text-[10px] text-slate-500">₹3,200 ÷ 2</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-850 border border-slate-700">
              <span className="text-xs text-slate-400 block">4 Orders (50% Util)</span>
              <span className="text-xl font-bold text-amber-400 mt-1 block">₹800 / order</span>
              <span className="text-[10px] text-slate-500">₹3,200 ÷ 4</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-850 border border-slate-700">
              <span className="text-xs text-slate-400 block">6 Orders (75% Util)</span>
              <span className="text-xl font-bold text-emerald-400 mt-1 block">₹533.33 / order</span>
              <span className="text-[10px] text-slate-500">₹3,200 ÷ 6</span>
            </div>
            <div className="p-4 rounded-xl bg-emerald-950/50 border border-emerald-500/40">
              <span className="text-xs text-emerald-300 font-bold block">8 Orders (100% Optimal)</span>
              <span className="text-xl font-black text-white mt-1 block">₹400 / order</span>
              <span className="text-[10px] text-emerald-400 font-semibold">₹3,200 ÷ 8</span>
            </div>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Pilot Fee charged to shop: <strong>₹650/order</strong>. At 8 orders, Platform Revenue = ₹5,200; Net Contribution = <strong>+₹2,000 / day</strong> per vehicle.
          </p>
        </div>
      ),
    },
    {
      id: 7,
      category: '7. Driver View',
      title: 'Mobile-Friendly Driver Execution Interface',
      subtitle: 'Dedicated 2-person crew navigating turn-by-turn with unboxing SOPs',
      navTabTarget: 'driver',
      content: (
        <div className="space-y-6">
          <p className="text-base text-slate-300 leading-relaxed">
            The driver receives the digital run-sheet on their smartphone. Real-time sequence shows addresses, client contact, unboxing notes, and arrival countdowns.
          </p>
          <div className="p-5 rounded-2xl bg-slate-850 border border-slate-700 space-y-3">
            <h4 className="font-bold text-emerald-400 text-sm">Standardized White-Glove Handling SOP:</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-300">
              <div className="p-3 bg-slate-900 rounded-lg">1. Call ahead 15 min prior to arrival.</div>
              <div className="p-3 bg-slate-900 rounded-lg">2. Carry up with padded blankets & corner guards.</div>
              <div className="p-3 bg-slate-900 rounded-lg">3. Unbox & position in requested room.</div>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 8,
      category: '8. Proof of Delivery',
      title: 'Digital Verification: Zero Dispute Logistics',
      subtitle: 'Customer signature + unboxing photo proof sent instantly to retailer',
      navTabTarget: 'driver',
      content: (
        <div className="space-y-6">
          <p className="text-base text-slate-300 leading-relaxed">
            Eliminating the single biggest friction in furniture delivery: scratch and late-arrival disputes.
          </p>
          <div className="p-5 rounded-2xl bg-teal-950/40 border border-teal-500/40 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-1">
              <span className="text-xs font-bold text-teal-400 uppercase">Automated Delivery Receipt</span>
              <h4 className="text-2xl font-black text-white">✓ Delivered at 10:42 AM</h4>
              <p className="text-xs text-slate-300">
                Customer: <strong>Rahul Sharma</strong> · Order: <strong>FR-260001</strong> · Signed & Unboxed
              </p>
            </div>
            <div className="text-xs text-slate-300 space-y-1">
              <div>📷 Photo proof captured on site</div>
              <div>✍️ Touchscreen digital signature verified</div>
              <div>💬 Instant WhatsApp confirmation link to retailer</div>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 9,
      category: '9. Analytics',
      title: 'Dynamic Operational Analytics & Savings Realized',
      subtitle: 'Tracking utilization rates, cost curves, and merchant retention',
      navTabTarget: 'analytics',
      content: (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-slate-850 border border-slate-700 text-center">
              <span className="text-xs text-slate-400 block">Orders Consolidated</span>
              <span className="text-2xl font-black text-emerald-400 mt-1 block">
                {dashboardMetrics.consolidatedOrders}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-slate-850 border border-slate-700 text-center">
              <span className="text-xs text-slate-400 block">Avg Capacity Util</span>
              <span className="text-2xl font-black text-indigo-400 mt-1 block">
                {dashboardMetrics.averageUtilization}%
              </span>
            </div>
            <div className="p-4 rounded-xl bg-slate-850 border border-slate-700 text-center">
              <span className="text-xs text-slate-400 block">Avg Cost / Order</span>
              <span className="text-2xl font-black text-amber-400 mt-1 block">
                ₹{dashboardMetrics.averageCostPerOrder}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-slate-850 border border-slate-700 text-center">
              <span className="text-xs text-slate-400 block">Estimated Savings</span>
              <span className="text-2xl font-black text-emerald-400 mt-1 block">
                ₹{dashboardMetrics.estimatedSavings.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
          <p className="text-xs text-slate-400">
            Realized merchant savings of over 56% compared to baseline on-demand tempo hires.
          </p>
        </div>
      ),
    },
    {
      id: 10,
      category: '10. Business Model',
      title: 'Interactive Business Model Canvas',
      subtitle: 'The 9-block architecture powering FurniRoute',
      navTabTarget: 'gtm-hub',
      content: (
        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-850 border border-slate-700">
              <strong className="text-indigo-400 block">Key Partners</strong>
              <span className="text-slate-400">Furniture Merchant Associations, 14-ft Truck Owners, Transit Insurers.</span>
            </div>
            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40">
              <strong className="text-emerald-400 block">Value Proposition</strong>
              <span className="text-slate-300">56% lower delivery cost (₹650 flat), zero scratch disputes, scheduled delivery slots.</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-850 border border-slate-700">
              <strong className="text-indigo-400 block">Customer Segments</strong>
              <span className="text-slate-400">Independent furniture shops, carpentry workshops, D2C mattress makers.</span>
            </div>
            <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/30">
              <strong className="text-rose-400 block">Cost Structure</strong>
              <span className="text-slate-300">₹3,200/day fixed truck lease + driver + fuel; ₹800 helper wages; ₹15/order software.</span>
            </div>
            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40">
              <strong className="text-emerald-400 block">Revenue Streams</strong>
              <span className="text-slate-300">₹650 delivery fee + assembly add-ons (₹200) + staircase fees (₹150).</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-850 border border-slate-700">
              <strong className="text-indigo-400 block">Channels</strong>
              <span className="text-slate-400">Field sales in furniture clusters, web app portal, WhatsApp booking bot.</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 11,
      category: '11. SWOT & Risks',
      title: 'Risk Identification & Strategic Mitigations',
      subtitle: 'Proactive contingency planning to safeguard delivery operations',
      navTabTarget: 'gtm-hub',
      content: (
        <div className="space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-slate-850 border border-slate-700 flex justify-between items-center">
            <div>
              <strong className="text-rose-400 block">Risk: Low Order Density in Early Pilot</strong>
              <span className="text-slate-300">Mitigation: Concentrate pilot strictly in single ultra-dense market cluster (Turbhe).</span>
            </div>
            <span className="text-emerald-400 font-bold">Solved</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-850 border border-slate-700 flex justify-between items-center">
            <div>
              <strong className="text-rose-400 block">Risk: Multi-Stop Cascading Delays</strong>
              <span className="text-slate-300">Mitigation: Build 25-minute buffer windows; call next stop 20 mins prior.</span>
            </div>
            <span className="text-emerald-400 font-bold">Solved</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-850 border border-slate-700 flex justify-between items-center">
            <div>
              <strong className="text-rose-400 block">Risk: Furniture Scratches & Claims</strong>
              <span className="text-slate-300">Mitigation: Enclosed 14-ft container, padded blankets, mandatory photo POD.</span>
            </div>
            <span className="text-emerald-400 font-bold">Solved</span>
          </div>
        </div>
      ),
    },
    {
      id: 12,
      category: '12. 90-Day Pilot Plan',
      title: 'Pilot-to-Scale Execution Milestones',
      subtitle: 'From 5 shops (100 orders) to 30+ shops across Navi Mumbai',
      navTabTarget: 'gtm-hub',
      content: (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-850 border border-slate-700 space-y-2">
            <span className="text-indigo-400 font-bold uppercase block text-[10px]">Days 1 – 30</span>
            <h5 className="font-bold text-white text-sm">Phase 1: Pilot Validation</h5>
            <ul className="text-slate-400 space-y-1">
              <li>• 5–10 furniture shops</li>
              <li>• 1 shared 14-ft truck</li>
              <li>• 100 delivery orders target</li>
              <li>• Prove zero transit damage</li>
            </ul>
          </div>
          <div className="p-4 rounded-xl bg-slate-850 border border-slate-700 space-y-2">
            <span className="text-emerald-400 font-bold uppercase block text-[10px]">Days 31 – 60</span>
            <h5 className="font-bold text-white text-sm">Phase 2: Density Optimization</h5>
            <ul className="text-slate-400 space-y-1">
              <li>• 15–25 furniture shops</li>
              <li>• Fixed morning/afternoon slots</li>
              <li>• 70%+ vehicle utilization</li>
              <li>• Sustained positive margin</li>
            </ul>
          </div>
          <div className="p-4 rounded-xl bg-slate-850 border border-slate-700 space-y-2">
            <span className="text-teal-400 font-bold uppercase block text-[10px]">Days 61 – 90</span>
            <h5 className="font-bold text-white text-sm">Phase 3: Fleet Scale</h5>
            <ul className="text-slate-400 space-y-1">
              <li>• 30+ participating shops</li>
              <li>• Deploy Truck #2 (Panvel)</li>
              <li>• 80%+ capacity utilization</li>
              <li>• 95%+ on-time success rate</li>
            </ul>
          </div>
        </div>
      ),
    },
  ];

  const currentSlide = slides[currentSlideIndex] || slides[0];

  useEffect(() => {
    if (!isPresentationOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'Space') {
        setCurrentSlideIndex((prev) => Math.min(slides.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentSlideIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'Escape') {
        setIsPresentationOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPresentationOpen, slides.length]);

  if (!isPresentationOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-xl flex flex-col justify-between text-white animate-in fade-in duration-200">
      <div className="p-4 sm:p-6 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center font-black">
            FR
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm tracking-tight text-white">FurniRoute Case Study Pitch</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold">
                SLIDE {currentSlide.id} OF {slides.length}
              </span>
            </div>
            <span className="text-xs text-slate-400">{currentSlide.category}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {currentSlide.navTabTarget && (
            <button
              onClick={() => {
                setIsPresentationOpen(false);
                onNavigateTab(currentSlide.navTabTarget!);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 transition"
            >
              <span>Inspect Live in App</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            onClick={() => setIsPresentationOpen(false)}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
            title="Close Presentation Mode (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 max-w-5xl w-full mx-auto p-6 sm:p-10 flex flex-col justify-center overflow-y-auto">
        <div className="space-y-3 mb-6">
          <span className="text-xs uppercase font-extrabold tracking-widest text-emerald-400">
            {currentSlide.category}
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            {currentSlide.title}
          </h2>
          <p className="text-base text-slate-400 font-medium">
            {currentSlide.subtitle}
          </p>
        </div>

        <div className="bg-slate-900/80 rounded-3xl border border-slate-800 p-6 sm:p-8 shadow-2xl">
          {currentSlide.content}
        </div>
      </div>

      <div className="p-4 sm:p-6 border-t border-slate-800 flex items-center justify-between">
        <div className="text-xs text-slate-400 hidden sm:block">
          Use <strong className="text-slate-200">←</strong> and <strong className="text-slate-200">→</strong> keys on your keyboard to navigate slides
        </div>

        <div className="flex items-center gap-3 mx-auto sm:mx-0">
          <button
            onClick={() => setCurrentSlideIndex((prev) => Math.max(0, prev - 1))}
            disabled={currentSlideIndex === 0}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white disabled:opacity-40 text-xs font-bold transition"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-1.5 overflow-x-auto max-w-[200px] sm:max-w-none px-2 scrollbar-none">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => setCurrentSlideIndex(idx)}
                className={`w-6 h-6 rounded-md text-[11px] font-bold transition ${
                  currentSlideIndex === idx
                    ? 'bg-emerald-500 text-slate-950 font-black'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {s.id}
              </button>
            ))}
          </div>

          <button
            onClick={() =>
              setCurrentSlideIndex((prev) => Math.min(slides.length - 1, prev + 1))
            }
            disabled={currentSlideIndex === slides.length - 1}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}


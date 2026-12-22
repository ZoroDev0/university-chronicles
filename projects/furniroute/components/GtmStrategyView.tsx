'use client';

import React, { useState } from 'react';
import { CustomerValueCallout } from './CustomerValueCallout';
import {
  Target,
  Compass,
  GitMerge,
  PieChart,
  ShieldAlert,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Award,
} from 'lucide-react';

export function GtmStrategyView() {
  const [activeSection, setActiveSection] = useState<
    'overview' | 'bmc' | 'journey' | 'supplychain' | 'swot' | 'risks' | 'pilot'
  >('overview');

  return (
    <div className="space-y-6">
      <CustomerValueCallout
        headline="FurniRoute Go-to-Market (GTM) Strategy & Institutional Business Plan"
        subtext="A sustainable logistics venture must align merchant incentives, driver operations, and route density. This section outlines our commercial blueprint, 9-block business model canvas, supply chain swimlanes, unit economics, risk matrices, and 90-day pilot validation milestones."
        metric="90-Day Pilot"
        badge="STRATEGIC ROADMAP"
        variant="blue"
      />

      <div className="flex items-center gap-1.5 overflow-x-auto bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm scrollbar-none">
        {[
          { id: 'overview', label: '1. Executive & Market', icon: Target },
          { id: 'bmc', label: '2. Business Model Canvas', icon: PieChart },
          { id: 'journey', label: '3. Customer Journey', icon: Compass },
          { id: 'supplychain', label: '4. Supply Chain Flow', icon: GitMerge },
          { id: 'swot', label: '5. SWOT Analysis', icon: Award },
          { id: 'risks', label: '6. Risk & Mitigation', icon: ShieldAlert },
          { id: 'pilot', label: '7. 90-Day Pilot Plan', icon: Calendar },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveSection(item.id as any)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                isActive
                  ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {activeSection === 'overview' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
              <span className="text-xs font-black uppercase tracking-wider text-rose-600 dark:text-rose-400">
                The Core Customer Problem
              </span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Fragmented, Costly & Unpredictable Solo Deliveries
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Independent furniture stores sell heavy, bulky products (sofas, beds, dining tables). However, 85% do not own dedicated delivery fleets. Instead, they hire on-demand tempos on an ad-hoc basis for every single order.
              </p>
              <div className="space-y-2 pt-2">
                {[
                  { title: 'Exorbitant Freight Cost', desc: '₹1,500 - ₹2,000 per delivery trip, consuming 5–8% of gross sale value.' },
                  { title: 'Zero Utilization Efficiency', desc: 'Vehicles travel 70% empty on delivery and 100% empty on return legs.' },
                  { title: 'Customer Delivery Friction', desc: 'Unreliable arrival windows, unverified delivery boys, scratch disputes.' },
                  { title: 'Manual Coordination Hassle', desc: 'Shop owners spend 1.5+ hours daily haggling with tempo drivers.' },
                ].map((item, i) => (
                  <div key={i} className="p-3 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 text-xs">
                    <strong className="text-rose-700 dark:text-rose-400 block">{item.title}</strong>
                    <span className="text-slate-600 dark:text-slate-300">{item.desc}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
              <span className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                The FurniRoute Solution
              </span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Shared Delivery Pool in a Standard 14-ft Vehicle
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                FurniRoute pools furniture orders from multiple non-competing shops going to the same geographic corridor into a scheduled milk-run using a 14-foot enclosed container truck.
              </p>
              <div className="space-y-2 pt-2">
                {[
                  { title: 'Flat Affordable Fee (₹650)', desc: 'Saves the furniture shop ₹850 immediately on every dispatched delivery.' },
                  { title: 'High Density (8 Orders / Route)', desc: 'Drives operating cost down to ₹400/order, unlocking healthy margins.' },
                  { title: 'Digital Proof of Delivery (POD)', desc: 'Real-time photos, customer signature, and automated SMS tracking.' },
                  { title: 'Trained Furniture Handlers', desc: 'Two dedicated movers on board equipped with blankets, straps, and dollies.' },
                ].map((item, i) => (
                  <div key={i} className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-500/30 text-xs">
                    <strong className="text-emerald-700 dark:text-emerald-400 block">{item.title}</strong>
                    <span className="text-slate-600 dark:text-slate-300">{item.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-indigo-500" />
              <span>Target Customers & Acquisition Playbook</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 space-y-2">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Primary Target Customer</span>
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">Local Independent Furniture Stores</h4>
                <p className="text-slate-500">
                  Showrooms located in concentrated furniture clusters (e.g. Turbhe MIDC, Oshiwara, Kirti Nagar) doing 15–40 deliveries monthly.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 space-y-2">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Acquisition Channel 1</span>
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">Direct Cluster Onboarding</h4>
                <p className="text-slate-500">
                  On-the-ground field associates physically visiting shop owners in dense market corridors. Offer a 'First Delivery Free' pilot guarantee to build trust.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 space-y-2">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Acquisition Channel 2</span>
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">Merchant Association Partnerships</h4>
                <p className="text-slate-500">
                  Partner directly with local Furniture & Timber Merchants Associations to become their endorsed logistics partner with tier-volume rebates.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSection === 'bmc' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <PieChart className="w-5 h-5 text-indigo-500" />
                <span>Interactive Business Model Canvas (9 Key Building Blocks)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Strategic blueprint mapping value generation, distribution channels, and unit economics.
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
              Lean Canvas v1.2
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-black uppercase text-indigo-500 block mb-1">Key Partners</span>
                <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                  <li>• Local Furniture Merchants Associations</li>
                  <li>• Dedicated 14-ft Fleet Truck Owners (3PL contracts)</li>
                  <li>• Furniture Carpenter & Helper Collectives</li>
                  <li>• Transit Insurance Underwriters (IFFCO-Tokio/HDFC Ergo)</li>
                </ul>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-black uppercase text-indigo-500 block mb-1">Key Activities</span>
                <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                  <li>• Algorithmic Corridor Consolidation</li>
                  <li>• Driver & Helper Training SOPs</li>
                  <li>• Central Hub Staging & Milk-Run Dispatch</li>
                  <li>• Merchant Relationship Management</li>
                </ul>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-500/40 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400 block mb-1">Value Propositions</span>
                <ul className="space-y-1.5 text-emerald-950 dark:text-emerald-200 font-medium">
                  <li>• <strong>56% Lower Freight:</strong> ₹650 vs ₹1,500 dedicated tempo.</li>
                  <li>• <strong>Guaranteed Windows:</strong> Morning/Afternoon scheduled slots.</li>
                  <li>• <strong>Zero Damage Dispute:</strong> Digital unboxing photo + signature POD.</li>
                  <li>• <strong>End-to-End Visibility:</strong> Live SMS customer tracking.</li>
                </ul>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-black uppercase text-indigo-500 block mb-1">Customer Relationships</span>
                <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                  <li>• Dedicated WhatsApp Operations Hotline</li>
                  <li>• Monthly Delivery Invoicing & Statements</li>
                  <li>• Immediate Claims Guarantee (&lt;24h resolution)</li>
                  <li>• Repeat Retailer Tier Loyalty Rebates</li>
                </ul>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-black uppercase text-indigo-500 block mb-1">Customer Segments</span>
                <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                  <li>• <strong>Primary:</strong> Small & Medium Furniture Shops (10–50 deliveries/mo)</li>
                  <li>• <strong>Secondary:</strong> Custom carpentry studios</li>
                  <li>• <strong>Tertiary:</strong> Direct-to-Consumer brands</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] font-black uppercase text-indigo-500 block mb-1">Key Resources</span>
                <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                  <li>• FurniRoute Consolidation Platform</li>
                  <li>• Fleet of 14-ft container trucks</li>
                  <li>• Central cluster sorting cross-dock</li>
                  <li>• Trained two-person handling crew</li>
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] font-black uppercase text-indigo-500 block mb-1">Channels</span>
                <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                  <li>• Direct Field Sales in Furniture Hubs</li>
                  <li>• Web App Shop Portal</li>
                  <li>• WhatsApp Business API Booking Bot</li>
                  <li>• Association trade flyer inserts</li>
                </ul>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40">
                <span className="text-[10px] font-black uppercase text-rose-600 dark:text-rose-400 block mb-1">Cost Structure</span>
                <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                  <li>• Fixed Truck Lease: ₹3,200/day (Driver + Fuel)</li>
                  <li>• Helper Crew Wages: ₹800/shift</li>
                  <li>• Platform Cloud & SMS Infrastructure: ₹15/order</li>
                  <li>• Protective Padding & Blankets: ₹30/route</li>
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-500/30">
                <span className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400 block mb-1">Revenue Streams</span>
                <ul className="space-y-1 text-emerald-950 dark:text-emerald-200 font-semibold">
                  <li>• Base Delivery Fee: ₹650 / medium order</li>
                  <li>• Assembly Add-On: ₹200 / unit</li>
                  <li>• Staircase Carry Fee (above 2nd floor): ₹150</li>
                  <li>• Express Same-Day Slot Premium: ₹250</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSection === 'journey' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5 animate-in fade-in duration-200">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Compass className="w-5 h-5 text-indigo-500" />
              <span>End-to-End Furniture Shop Customer Journey</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Mapping retailer actions, friction points, FurniRoute touchpoints, and expected outcomes across 8 lifecycle stages.
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                stage: '1. Awareness',
                action: 'Shop owner sees flyer or meets FurniRoute field rep in market.',
                pain: 'Tired of paying ₹1,600 per delivery to local tempo stands.',
                touchpoint: 'In-person pitch with live calculator showing ₹850 savings per delivery.',
                outcome: 'Decides to try 1 pilot booking on next sofa sale.',
              },
              {
                stage: '2. Registration',
                action: 'Opens FurniRoute portal on mobile/desktop; enters shop name & address.',
                pain: 'Hates complicated lengthy B2B onboarding forms and credit checks.',
                touchpoint: 'Instant 60-second mobile sign-up; active immediately.',
                outcome: 'Receives merchant ID & welcome WhatsApp confirmation.',
              },
              {
                stage: '3. Book Delivery',
                action: 'Enters customer name, address, furniture size, and preferred delivery window.',
                pain: 'Uncertain whether tempo will show up on time for afternoon delivery.',
                touchpoint: 'Instant order ID generation (e.g. FR-260001) & fixed ₹650 rate lock.',
                outcome: 'Order placed into FurniRoute regional corridor pool.',
              },
              {
                stage: '4. Order Consolidation',
                action: 'System clusters order with 5–7 nearby compatible deliveries.',
                pain: 'Shop doesn’t care about algorithms, only that furniture isn’t mixed with cement/oil.',
                touchpoint: 'Clean enclosed container truck dedicated solely to furniture.',
                outcome: 'Route FR-R101 created with 75–100% capacity utilization.',
              },
              {
                stage: '5. Route Confirmation',
                action: 'Shop receives notification that truck will arrive for pickup at 09:30 AM.',
                pain: 'Hates waiting around all morning for unreliable drivers.',
                touchpoint: 'Live driver tracking link and helper ETA countdown.',
                outcome: 'Smooth, damage-free loading with protective moving blankets.',
              },
              {
                stage: '6. Delivery & Unboxing',
                action: 'Driver and helper transport order to customer residence, carry up, and unbox.',
                pain: 'Customer disputes scratches or claims driver damaged doorframe.',
                touchpoint: 'Trained delivery crew follows standardized 5-point unboxing SOP.',
                outcome: 'Customer inspects furniture and expresses delight.',
              },
              {
                stage: '7. Proof of Delivery',
                action: 'Driver captures customer signature and unboxing photo on mobile app.',
                pain: 'Shop owner used to call driver 4 times asking: "Delivered or not?".',
                touchpoint: 'Real-time POD notification sent immediately to shop portal & WhatsApp.',
                outcome: 'Zero ambiguity; payment released; transaction complete.',
              },
              {
                stage: '8. Review & Repeat',
                action: 'Shop reviews monthly savings report showing ₹15,000+ saved on freight.',
                pain: 'Logistics was previously a headache; now it is a competitive advantage.',
                touchpoint: 'Dedicated account manager offers weekly standing corridor slots.',
                outcome: 'Shop routes 100% of local deliveries through FurniRoute.',
              },
            ].map((step, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs"
              >
                <div>
                  <span className="font-extrabold text-sm text-slate-900 dark:text-white block">
                    {step.stage}
                  </span>
                  <span className="text-slate-500 mt-1 block">{step.action}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-rose-500 block">Customer Pain Point</span>
                  <span className="text-slate-600 dark:text-slate-300">{step.pain}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-indigo-500 block">FurniRoute Touchpoint</span>
                  <span className="text-slate-600 dark:text-slate-300 font-medium">{step.touchpoint}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400 block">
                    Expected Outcome
                  </span>
                  <span className="text-emerald-700 dark:text-emerald-300 font-semibold">{step.outcome}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSection === 'supplychain' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5 animate-in fade-in duration-200">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <GitMerge className="w-5 h-5 text-indigo-500" />
              <span>Operating & Supply Chain Workflow with Responsible Parties</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Sequential flow of orders, physical custody, data handoffs, and accountability from initial booking to billing.
            </p>
          </div>

          <div className="space-y-3">
            {[
              { step: '1', role: 'Furniture Shop', title: 'Customer Order & Delivery Booking', desc: 'Shop makes retail sale, logs customer delivery request into FurniRoute web portal with item size, address, and readiness time.' },
              { step: '2', role: 'FurniRoute Algorithm', title: 'Order Ingestion & Corridor Clustering', desc: 'Platform analyzes ready orders, clusters by geographical proximity (Kharghar → Belapur → Nerul), enforces 8-order truck capacity limit, and moves excess orders to Next Route.' },
              { step: '3', role: 'Operations Manager', title: 'Route Planning & Vehicle Assignment', desc: 'Ops manager reviews smart consolidation proposal, validates vehicle capacity utilization (75–100%), and assigns designated 14-ft truck (e.g. FR-V001).' },
              { step: '4', role: 'Driver & Helper Crew', title: 'Cluster Hub Staging & Morning Dispatch', desc: 'Truck departs Turbhe staging depot, executes pickup milk-run across participating shops, inspects protective blankets, and departs for corridor stops.' },
              { step: '5', role: 'Customer & Driver', title: 'Customer Residence Delivery & Unboxing', desc: 'Driver calls ahead 15 minutes, navigates to residence, helpers carry furniture safely via elevator/stairs, unpack, and position furniture.' },
              { step: '6', role: 'Driver & Customer', title: 'Proof of Delivery (POD) Execution', desc: 'Customer inspects unboxed item, signs digital POD canvas on driver mobile phone, driver snaps verification photo, and triggers instant delivery confirmation.' },
              { step: '7', role: 'FurniRoute Platform', title: 'Analytics Update & Merchant Invoicing', desc: 'System marks order Delivered, recalculates route cost allocation (₹400–₹533), issues digital confirmation to shop owner, and compiles monthly consolidated invoice.' },
            ].map((node) => (
              <div
                key={node.step}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-lg bg-emerald-500 text-slate-950 font-black flex items-center justify-center shrink-0 text-sm">
                    {node.step}
                  </span>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-indigo-500 block">
                      Responsible Party: {node.role}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {node.title}
                    </h4>
                  </div>
                </div>

                <p className="text-slate-500 sm:max-w-md leading-relaxed text-[11px]">
                  {node.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSection === 'swot' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5 animate-in fade-in duration-200">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-indigo-500" />
              <span>Comprehensive SWOT Analysis</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Strategic evaluation of internal strengths & weaknesses, and external market opportunities & threats.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-500/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 text-xs">
                  Strengths (Internal Advantages)
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-200 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200">
                  Competitive Moat
                </span>
              </div>
              <ul className="space-y-2 text-slate-700 dark:text-slate-200">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>Drastic Cost Reduction:</strong> Drops freight cost from ₹1,500 down to ₹400–₹533 via shared capacity.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>Furniture-Specific Operations:</strong> Specialized enclosed 14-ft container with blankets and 2 trained helpers prevents scratches.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>Real-Time Transparency:</strong> Digital proof-of-delivery (photo + signature) stops customer damage disputes.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>Zero Asset-Heavy CapEx:</strong> Leases 14-ft vehicles from dedicated 3PL fleet owners on predictable daily contracts.</span>
                </li>
              </ul>
            </div>

            <div className="p-5 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-500/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400 text-xs">
                  Weaknesses (Internal Challenges)
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-200 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200">
                  Operational Bottlenecks
                </span>
              </div>
              <ul className="space-y-2 text-slate-700 dark:text-slate-200">
                <li className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span><strong>Order Density Dependence:</strong> Sub-70% vehicle utilization on lean weekdays lowers platform contribution margins.</span>
                </li>
                <li className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span><strong>Scheduling Rigidity:</strong> Multi-stop routes require standardized morning/afternoon delivery cutoffs.</span>
                </li>
                <li className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span><strong>Multi-Shop Pickup Overhead:</strong> First 45 minutes spent picking up goods across 3–4 adjacent stores before main corridor dispatch.</span>
                </li>
              </ul>
            </div>

            <div className="p-5 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-500/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-400 text-xs">
                  Opportunities (External Upside)
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-200 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200">
                  Expansion Levers
                </span>
              </div>
              <ul className="space-y-2 text-slate-700 dark:text-slate-200">
                <li className="flex items-start gap-2">
                  <TrendingUp className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                  <span><strong>Pan-Metropolitan Expansion:</strong> Scale to Mumbai MMR, Pune, Bengaluru, and NCR furniture corridors.</span>
                </li>
                <li className="flex items-start gap-2">
                  <TrendingUp className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                  <span><strong>Value-Added Services:</strong> In-home assembly (carpentry), packaging recycling, and old furniture buyback logistics.</span>
                </li>
                <li className="flex items-start gap-2">
                  <TrendingUp className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                  <span><strong>Online Marketplace Integration:</strong> Direct API plugins for Pepperfry Studio sellers and local online Shopify stores.</span>
                </li>
              </ul>
            </div>

            <div className="p-5 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-500/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-400 text-xs">
                  Threats (External Risks)
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-200 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200">
                  Market Headwinds
                </span>
              </div>
              <ul className="space-y-2 text-slate-700 dark:text-slate-200">
                <li className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span><strong>Large Logistics Monopolies:</strong> Aggregators (Porter, Uncle Delivery) introducing temporary predatory discounting.</span>
                </li>
                <li className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span><strong>Shop Resistance to Sharing:</strong> Misconception that putting orders in a shared vehicle will cause delays or mix-ups.</span>
                </li>
                <li className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span><strong>Urban Freight Restrictions:</strong> City entry curfews for commercial vehicles on major arterial highways during peak hours.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {activeSection === 'risks' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5 animate-in fade-in duration-200">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-500" />
              <span>5 Core Operational Risks & Mitigation Playbook</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Proactive contingency protocols to ensure high fulfillment reliability and protect brand trust.
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                risk: '1. Low Order Density in Early Pilot Stages',
                impact: 'Running routes with only 2–3 orders results in ₹1,066–₹1,600 cost/order, causing negative platform unit economics.',
                mitigation: 'Concentrate pilot strictly in a single ultra-dense market cluster (Turbhe Furniture Hub) and guarantee a fixed daily departure slot at 1:00 PM. Partner with 10 anchor shops committed to minimum weekly order volumes.',
                level: 'High Priority',
              },
              {
                risk: '2. Multi-Stop Cascading Delivery Delays',
                impact: 'A delay on Stop #1 (e.g. customer not home, broken elevator) cascades into late arrivals for subsequent stops.',
                mitigation: 'Build 25-minute buffer windows between consecutive stops. Mandate pre-call to next stop 20 minutes prior. If receiver is unresponsive after 10 minutes, reschedule delivery to end of route or return to hub without blocking other customers.',
                level: 'Medium Priority',
              },
              {
                risk: '3. Furniture Scratches or Transit Damage',
                impact: 'Furniture is high-value emotional cargo. A single damaged ₹45,000 dining table can destroy merchant trust and trigger costly claims.',
                mitigation: 'Equip every 14-ft container with high-density quilted moving blankets, E-track ratcheting straps, and corner foam protectors. Enforce mandatory unboxing photo documentation on driver mobile app before customer sign-off.',
                level: 'High Priority',
              },
              {
                risk: '4. Furniture Shop Hesitation & Resistance to Change',
                impact: 'Traditional store owners are accustomed to personal relationships with local tempo drivers and fear loss of control.',
                mitigation: 'Offer a "First Route Free" pilot guarantee. Assign a dedicated WhatsApp operations coordinator so shop owners never feel out of touch. Highlight verified digital POD receipts as a weapon against false customer return claims.',
                level: 'Medium Priority',
              },
              {
                risk: '5. Route & Destination Incompatibility',
                impact: 'Attempting to force deliveries from divergent directions (e.g. Panvel vs Thane) into one route blows up transit time.',
                mitigation: 'Strict algorithmic corridor bounding: System automatically segregates orders into discrete highway spines (Sion-Panvel Corridor vs Thane-Belapur Corridor). Never consolidate incompatible cross-city routes into a single vehicle.',
                level: 'High Priority',
              },
            ].map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    {item.risk}
                  </h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                    {item.level}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div className="p-3 rounded-lg bg-rose-50/40 dark:bg-rose-950/10 border border-rose-200/50 dark:border-rose-900/30">
                    <span className="text-[10px] font-bold text-rose-600 uppercase block mb-0.5">Potential Impact:</span>
                    <span className="text-slate-600 dark:text-slate-300">{item.impact}</span>
                  </div>

                  <div className="p-3 rounded-lg bg-emerald-50/40 dark:bg-emerald-950/10 border border-emerald-500/30">
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase block mb-0.5">Concrete Mitigation Strategy:</span>
                    <span className="text-emerald-950 dark:text-emerald-200 font-medium">{item.mitigation}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSection === 'pilot' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5 animate-in fade-in duration-200">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-500" />
              <span>90-Day Pilot-to-Scale Execution Roadmap</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Structured 3-phase rollout designed to de-risk operations, validate merchant demand, and scale fleet utilization.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <span className="text-xs font-black uppercase text-indigo-500 tracking-wider">
                  DAYS 1 – 30
                </span>
                <h4 className="text-base font-black text-slate-900 dark:text-white">
                  Phase 1: Controlled Pilot Validation
                </h4>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  Focus on proof of concept in a single high-density retail market (Turbhe MIDC Furniture Market) with 1 shared 14-ft truck.
                </p>

                <div className="space-y-1.5 pt-2">
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <strong className="block text-slate-900 dark:text-white">Target Onboarding:</strong>
                    <span className="text-slate-500">5 – 10 local furniture shops</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <strong className="block text-slate-900 dark:text-white">Volume Target:</strong>
                    <span className="text-slate-500">100 completed delivery orders</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <strong className="block text-slate-900 dark:text-white">Key Metrics Tracked:</strong>
                    <span className="text-slate-500">Order density, pickup dwell time, damage rate (&lt;0.5%), merchant NPS.</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                  Goal: Prove operational reliability & zero damage.
                </span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <span className="text-xs font-black uppercase text-emerald-500 tracking-wider">
                  DAYS 31 – 60
                </span>
                <h4 className="text-base font-black text-slate-900 dark:text-white">
                  Phase 2: Density Optimization
                </h4>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  Expand footprint across adjacent shopping corridors (Vashi Sector 19 + Nerul MIDC). Introduce recurring morning/afternoon delivery slots.
                </p>

                <div className="space-y-1.5 pt-2">
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <strong className="block text-slate-900 dark:text-white">Target Onboarding:</strong>
                    <span className="text-slate-500">15 – 25 active furniture shops</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <strong className="block text-slate-900 dark:text-white">Utilization Target:</strong>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">70%+ average capacity utilization</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <strong className="block text-slate-900 dark:text-white">Process Upgrades:</strong>
                    <span className="text-slate-500">Automated SMS unboxing links, automated corridor route clustering.</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  Goal: Reach consistent positive unit economics per truck.
                </span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <span className="text-xs font-black uppercase text-teal-500 tracking-wider">
                  DAYS 61 – 90
                </span>
                <h4 className="text-base font-black text-slate-900 dark:text-white">
                  Phase 3: Scale & Fleet Expansion
                </h4>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  Scale to 30+ shops across Navi Mumbai. Deploy second dedicated 14-ft container truck (FR-V002) to service Extended Panvel corridor.
                </p>

                <div className="space-y-1.5 pt-2">
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <strong className="block text-slate-900 dark:text-white">Target Onboarding:</strong>
                    <span className="text-slate-500">30+ participating retail stores</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <strong className="block text-slate-900 dark:text-white">Fleet & Scale:</strong>
                    <span className="text-teal-600 dark:text-teal-400 font-bold">2 full-time trucks (16 daily capacity)</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <strong className="block text-slate-900 dark:text-white">KPI Benchmarks:</strong>
                    <span className="text-slate-500">80%+ utilization, 95%+ delivery window adherence, 80%+ repeat usage.</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400">
                  Goal: Establish profitable regional monopoly in Navi Mumbai.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


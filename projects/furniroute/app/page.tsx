'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Truck,
  ArrowRight,
  ArrowUpRight,
  Clock,
  Compass,
  FileCheck,
  ChevronDown,
  Layers,
  MapPin,
  Play,
  Menu,
  X,
  ShieldCheck,
  Package,
  Store,
  ExternalLink,
} from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export default function LandingPage() {
  const mainRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const routeLineRef = useRef<SVGPathElement>(null);
  const vehicleMarkerRef = useRef<SVGGElement>(null);
  const econSectionRef = useRef<HTMLDivElement>(null);
  
  const [scrolled, setScrolled] = useState(false);
  const [activeTier, setActiveTier] = useState<number>(8);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeProductTab, setActiveProductTab] = useState<'dashboard' | 'pool' | 'route' | 'driver'>('dashboard');
  const [hoveredService, setHoveredService] = useState<number | null>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const handleScroll = () => {
      setScrolled(window.scrollY > 30);
    };
    window.addEventListener('scroll', handleScroll);

    const ctx = gsap.context(() => {
      // 1. Hero Entrance Animation
      const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      heroTl
        .from('.hero-eyebrow', { opacity: 0, y: -20, duration: 0.8, delay: 0.1 })
        .from('.hero-title-line', {
          y: 80,
          opacity: 0,
          duration: 1.1,
          stagger: 0.15,
          ease: 'power4.out',
        }, '-=0.5')
        .from('.hero-paragraph', { opacity: 0, y: 30, duration: 0.8 }, '-=0.6')
        .from('.hero-cta-group', { opacity: 0, y: 20, duration: 0.7 }, '-=0.5')
        .from('.hero-illustration-wrap', {
          opacity: 0,
          scale: 0.94,
          y: 60,
          duration: 1.2,
          ease: 'power3.out',
        }, '-=0.7')
        .from('.hero-floating-element', {
          scale: 0,
          opacity: 0,
          stagger: 0.1,
          duration: 0.6,
          ease: 'back.out(1.7)',
        }, '-=0.5');

      // 2. Animate Process Line in Process Map
      gsap.fromTo(
        '.process-flow-line',
        { strokeDashoffset: 1200, strokeDasharray: 1200 },
        {
          strokeDashoffset: 0,
          duration: 2.5,
          ease: 'none',
          scrollTrigger: {
            trigger: '.process-map-section',
            start: 'top 75%',
            end: 'bottom 40%',
            scrub: 1,
          },
        }
      );

      // 3. Huge Numbers Entrance in How It Works
      gsap.utils.toArray<HTMLElement>('.process-step-row').forEach((row) => {
        gsap.from(row.querySelector('.process-big-num'), {
          y: 60,
          opacity: 0,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: row,
            start: 'top 85%',
          },
        });
        gsap.from(row.querySelector('.process-content-col'), {
          x: 40,
          opacity: 0,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: row,
            start: 'top 85%',
          },
        });
      });

      // 4. Route Waypoint Line Animation
      if (routeLineRef.current && vehicleMarkerRef.current) {
        const pathLength = routeLineRef.current.getTotalLength();
        gsap.set(routeLineRef.current, {
          strokeDasharray: pathLength,
          strokeDashoffset: pathLength,
        });

        gsap.to(routeLineRef.current, {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: '.route-section',
            start: 'top 70%',
            end: 'bottom 60%',
            scrub: 1.2,
          },
        });

        gsap.to(vehicleMarkerRef.current, {
          motionPath: undefined,
          y: 280,
          ease: 'none',
          scrollTrigger: {
            trigger: '.route-section',
            start: 'top 70%',
            end: 'bottom 60%',
            scrub: 1.2,
          },
        });
      }

      // 5. Economics Dynamic Scroll Numbers
      if (econSectionRef.current) {
        ScrollTrigger.create({
          trigger: econSectionRef.current,
          start: 'top 60%',
          onEnter: () => {
            gsap.from('.econ-number-display', {
              textContent: 0,
              duration: 1.5,
              snap: { textContent: 1 },
              stagger: 0.2,
            });
          },
        });
      }

      // 6. Section Headers Upward Fade & Reveal
      gsap.utils.toArray<HTMLElement>('.editorial-header').forEach((el) => {
        gsap.from(el, {
          y: 50,
          opacity: 0,
          duration: 1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 85%',
          },
        });
      });
    }, mainRef);

    return () => {
      ctx.revert();
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  return (
    <div
      ref={mainRef}
      className="min-h-screen bg-[#FAF9F5] text-[#12151A] font-sans selection:bg-[#0E0F18] selection:text-[#FAF9F5] overflow-x-hidden"
    >
      {/* ========================================================
          1. MINIMAL EDITORIAL NAVBAR (Exact MuseLogist style)
          ======================================================== */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-[#FAF9F5]/95 backdrop-blur-md border-b border-black/[0.08] shadow-[0_4px_24px_rgba(0,0,0,0.02)]'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        <div className="max-w-[1400px] mx-auto px-6 sm:px-10 lg:px-16 h-20 sm:h-24 flex items-center justify-between">
          {/* Logo: Clean, Bold, Architectural */}
          <Link href="/" className="flex items-center gap-3 group">
            <span className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#0E0F18]">
              FurniRoute
            </span>
          </Link>

          {/* Center Navigation Links */}
          <nav className="hidden lg:flex items-center gap-10 text-[15px] font-semibold text-[#12151A]/80 tracking-normal">
            <a href="#services" className="hover:text-[#0E0F18] transition-colors">
              Services
            </a>
            <a href="#how-it-works" className="hover:text-[#0E0F18] transition-colors">
              How It Works
            </a>
            <a href="#for-shops" className="hover:text-[#0E0F18] transition-colors">
              For Shops
            </a>
            <a href="#routes" className="hover:text-[#0E0F18] transition-colors">
              Routes
            </a>
            <a href="#economics" className="hover:text-[#0E0F18] transition-colors">
              Economics
            </a>
            <a href="#faq" className="hover:text-[#0E0F18] transition-colors">
              FAQ
            </a>
          </nav>

          {/* Right Action: MuseLogist-style Tactile Button */}
          <div className="hidden sm:flex items-center gap-5">
            <Link
              href="/login"
              className="text-sm font-bold text-[#12151A] hover:opacity-70 px-2 py-1 transition-opacity"
            >
              Login
            </Link>
            <Link
              href="/app"
              className="relative inline-flex items-center justify-center px-7 py-3 bg-[#0E0F18] text-white font-bold text-sm border-2 border-[#0E0F18] shadow-[4px_4px_0px_rgba(14,15,24,0.15)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
            >
              Get Started
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-[#0E0F18]"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#FAF9F5] border-b border-black/[0.08] px-8 py-6 space-y-4">
            <nav className="flex flex-col gap-4 font-bold text-base text-[#12151A]">
              <a href="#services" onClick={() => setMobileMenuOpen(false)}>Services</a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>How It Works</a>
              <a href="#for-shops" onClick={() => setMobileMenuOpen(false)}>For Shops</a>
              <a href="#routes" onClick={() => setMobileMenuOpen(false)}>Routes</a>
              <a href="#economics" onClick={() => setMobileMenuOpen(false)}>Economics</a>
              <a href="#faq" onClick={() => setMobileMenuOpen(false)}>FAQ</a>
            </nav>
            <div className="pt-4 border-t border-black/[0.08] flex items-center justify-between">
              <Link href="/login" className="font-bold text-sm">
                Login
              </Link>
              <Link
                href="/app"
                className="px-6 py-2.5 bg-[#0E0F18] text-white font-bold text-sm"
              >
                Get Started →
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* ========================================================
          2. HERO — HUGE EDITORIAL TYPOGRAPHY & CINEMATIC ISOMETRIC LOGISTICS
          ======================================================== */}
      <section
        ref={heroRef}
        className="pt-36 sm:pt-44 lg:pt-48 pb-20 sm:pb-32 px-6 sm:px-10 lg:px-16 max-w-[1400px] mx-auto relative"
      >
        <div className="text-center max-w-5xl mx-auto space-y-6">
          {/* Eyebrow */}
          <div className="hero-eyebrow inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-black/[0.1] bg-white text-[12px] font-bold uppercase tracking-widest text-[#12151A]/70 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            <span>FURNITURE DELIVERY NETWORK</span>
          </div>

          {/* Huge Display Heading (MuseLogist scale: clamp 64px - 140px) */}
          <div className="space-y-1 sm:space-y-2 overflow-hidden">
            <div className="overflow-hidden">
              <h1 className="hero-title-line font-display font-black text-5xl sm:text-7xl lg:text-[92px] xl:text-[104px] tracking-tight leading-[0.98] text-[#0E0F18]">
                Furniture deliveries,
              </h1>
            </div>
            <div className="overflow-hidden">
              <h1 className="hero-title-line font-display font-black text-5xl sm:text-7xl lg:text-[92px] xl:text-[104px] tracking-tight leading-[0.98] text-[#0E0F18]">
                shared intelligently.
              </h1>
            </div>
          </div>

          {/* Supporting Copy */}
          <p className="hero-paragraph text-lg sm:text-2xl text-[#12151A]/70 font-normal max-w-3xl mx-auto leading-relaxed pt-2">
            FurniRoute helps local furniture retailers share delivery capacity, reduce wasted trips,
            and move more orders through smarter scheduled routes.
          </p>

          {/* Editorial Tactile CTAs (MuseLogist style) */}
          <div className="hero-cta-group flex flex-wrap items-center justify-center gap-5 pt-4">
            <Link
              href="/app"
              className="inline-flex items-center justify-center px-9 py-4 bg-white text-[#0E0F18] font-extrabold text-base border-2 border-[#0E0F18] shadow-[5px_5px_0px_#0E0F18] hover:shadow-[2px_2px_0px_#0E0F18] hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
            >
              Get Started
            </Link>

            <a
              href="#how-it-works"
              className="inline-flex items-center justify-center gap-3 px-8 py-4 text-[#0E0F18] font-bold text-base hover:opacity-75 transition-opacity group"
            >
              <div className="w-8 h-8 rounded-full border-2 border-[#0E0F18] flex items-center justify-center group-hover:scale-105 transition-transform">
                <Play className="w-3.5 h-3.5 fill-[#0E0F18] ml-0.5" />
              </div>
              <span>Watch how it works</span>
            </a>
          </div>
        </div>

        {/* Large Editorial Logistics Visual Composition (MuseLogist-inspired SVG architecture) */}
        <div className="hero-illustration-wrap mt-16 sm:mt-24 relative max-w-6xl mx-auto">
          {/* Isometric Logistics Hub Illustration */}
          <div className="relative rounded-2xl bg-white border-2 border-[#0E0F18] shadow-[10px_10px_0px_rgba(14,15,24,0.06)] p-6 sm:p-12 overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Left Details & Status */}
              <div className="lg:col-span-4 space-y-6">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-widest font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-1 border border-emerald-200 rounded">
                    Active Milk-Run Route
                  </span>
                  <h2 className="font-display font-extrabold text-3xl text-[#0E0F18] mt-2">
                    Corridor #FR-101
                  </h2>
                  <p className="text-xs text-slate-500 font-medium mt-1">
                    Sion-Panvel Highway Spine · Turbhe Hub Dispatch
                  </p>
                </div>

                <div className="space-y-2 border-t border-black/[0.08] pt-4 text-xs font-semibold">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Asset:</span>
                    <span className="text-[#0E0F18] font-bold">14-ft Shared Container</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Fixed Cost:</span>
                    <span className="text-[#0E0F18] font-bold">₹3,200 / day</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Capacity Staged:</span>
                    <span className="text-emerald-700 font-bold">8 / 8 Orders (100%)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Unit Freight:</span>
                    <span className="text-emerald-700 font-bold">₹400 / order</span>
                  </div>
                </div>

                <div className="pt-2">
                  <span className="text-[11px] font-mono text-slate-400 block mb-1">
                    Kharghar → Belapur → Seawoods → Nerul
                  </span>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-600 h-full w-full" />
                  </div>
                </div>
              </div>

              {/* Right Architectural Line Art Canvas */}
              <div className="lg:col-span-8 relative min-h-[300px] sm:min-h-[380px] flex items-center justify-center bg-[#FAF9F5] border border-black/[0.08] rounded-xl p-6 sm:p-8">
                {/* Architectural Blueprint Isometric Grid */}
                <svg
                  viewBox="0 0 700 360"
                  className="w-full h-auto max-h-[340px]"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Road Grid */}
                  <path
                    d="M 50,300 L 650,300"
                    stroke="#D1D5DB"
                    strokeWidth="3"
                    strokeDasharray="8 8"
                  />
                  <path
                    d="M 80,300 Q 200,160 380,180 T 620,100"
                    stroke="#0E0F18"
                    strokeWidth="3"
                    fill="none"
                  />

                  {/* Warehouse Depot Block */}
                  <g className="hero-floating-element" transform="translate(60, 100)">
                    <rect
                      x="0"
                      y="40"
                      width="160"
                      height="120"
                      fill="#FFFFFF"
                      stroke="#0E0F18"
                      strokeWidth="2.5"
                    />
                    <polygon
                      points="0,40 40,10 200,10 160,40"
                      fill="#EFECE6"
                      stroke="#0E0F18"
                      strokeWidth="2.5"
                    />
                    <polygon
                      points="160,40 200,10 200,130 160,160"
                      fill="#E1DDD3"
                      stroke="#0E0F18"
                      strokeWidth="2.5"
                    />
                    {/* Bay doors */}
                    <rect x="25" y="80" width="45" height="80" fill="#0E0F18" />
                    <rect x="90" y="80" width="45" height="80" fill="#0E0F18" />
                    {/* Sign */}
                    <rect x="30" y="50" width="100" height="20" fill="#FEF08A" stroke="#0E0F18" strokeWidth="1.5" />
                    <text x="42" y="64" fontFamily="monospace" fontSize="10" fontWeight="bold" fill="#0E0F18">
                      TURBHE DEPOT
                    </text>
                  </g>

                  {/* 14-ft Delivery Vehicle */}
                  <g className="hero-floating-element" transform="translate(300, 170)">
                    {/* Truck container */}
                    <rect
                      x="0"
                      y="20"
                      width="140"
                      height="70"
                      fill="#FFFFFF"
                      stroke="#0E0F18"
                      strokeWidth="2.5"
                      rx="4"
                    />
                    {/* Brand mark on truck */}
                    <rect x="15" y="32" width="110" height="30" fill="#10B981" stroke="#0E0F18" strokeWidth="1.5" />
                    <text x="25" y="52" fontFamily="sans-serif" fontSize="12" fontWeight="900" fill="#FFFFFF">
                      FurniRoute 14ft
                    </text>
                    {/* Truck cab */}
                    <path
                      d="M 140,40 L 175,40 L 195,65 L 195,90 L 140,90 Z"
                      fill="#EFECE6"
                      stroke="#0E0F18"
                      strokeWidth="2.5"
                    />
                    <rect x="150" y="46" width="28" height="22" fill="#93C5FD" stroke="#0E0F18" strokeWidth="1.5" />
                    {/* Wheels */}
                    <circle cx="35" cy="95" r="14" fill="#0E0F18" />
                    <circle cx="35" cy="95" r="6" fill="#FFFFFF" />
                    <circle cx="105" cy="95" r="14" fill="#0E0F18" />
                    <circle cx="105" cy="95" r="6" fill="#FFFFFF" />
                    <circle cx="170" cy="95" r="14" fill="#0E0F18" />
                    <circle cx="170" cy="95" r="6" fill="#FFFFFF" />
                  </g>

                  {/* 8 Staged Cargo Units */}
                  <g className="hero-floating-element" transform="translate(480, 160)">
                    <g transform="translate(0, 0)">
                      <rect x="0" y="20" width="35" height="35" fill="#FEF08A" stroke="#0E0F18" strokeWidth="2" />
                      <text x="8" y="42" fontSize="10" fontWeight="bold">Sofa</text>
                    </g>
                    <g transform="translate(40, -10)">
                      <rect x="0" y="20" width="35" height="35" fill="#BBF7D0" stroke="#0E0F18" strokeWidth="2" />
                      <text x="9" y="42" fontSize="10" fontWeight="bold">Bed</text>
                    </g>
                    <g transform="translate(80, 15)">
                      <rect x="0" y="20" width="35" height="35" fill="#BAE6FD" stroke="#0E0F18" strokeWidth="2" />
                      <text x="5" y="42" fontSize="9" fontWeight="bold">Table</text>
                    </g>
                    <g transform="translate(35, 30)">
                      <rect x="0" y="20" width="40" height="35" fill="#FED7AA" stroke="#0E0F18" strokeWidth="2" />
                      <text x="4" y="42" fontSize="9" fontWeight="bold">Wardrobe</text>
                    </g>
                  </g>

                  {/* Waypoint Pins */}
                  <g transform="translate(230, 210)">
                    <circle cx="0" cy="0" r="7" fill="#0E0F18" />
                    <text x="-25" y="-12" fontSize="10" fontWeight="bold" fill="#0E0F18">Kharghar</text>
                  </g>
                  <g transform="translate(410, 190)">
                    <circle cx="0" cy="0" r="7" fill="#0E0F18" />
                    <text x="-15" y="-12" fontSize="10" fontWeight="bold" fill="#0E0F18">Belapur</text>
                  </g>
                  <g transform="translate(590, 120)">
                    <circle cx="0" cy="0" r="7" fill="#10B981" stroke="#0E0F18" strokeWidth="2" />
                    <text x="-15" y="-14" fontSize="10" fontWeight="bold" fill="#0E0F18">Nerul</text>
                  </g>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          3. RESTRAINED OPERATIONAL PROOF STRIP (Full-Width, Minimal)
          ======================================================== */}
      <section className="border-y-2 border-[#0E0F18] bg-white py-12 px-6 sm:px-10 lg:px-16">
        <div className="max-w-[1400px] mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
          <div className="space-y-1">
            <span className="text-[12px] font-mono uppercase tracking-widest text-slate-400 block font-bold">
              Standard Vehicle
            </span>
            <span className="font-display font-black text-3xl sm:text-4xl text-[#0E0F18] block tracking-tight">
              ONE 14-FT TRUCK
            </span>
            <p className="text-xs text-slate-500 font-medium">
              Equipped with 2 certified furniture movers.
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[12px] font-mono uppercase tracking-widest text-slate-400 block font-bold">
              Route Payload
            </span>
            <span className="font-display font-black text-3xl sm:text-4xl text-[#0E0F18] block tracking-tight">
              UP TO 8 ORDERS
            </span>
            <p className="text-xs text-slate-500 font-medium">
              Medium bulk items sequenced along one spine.
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[12px] font-mono uppercase tracking-widest text-slate-400 block font-bold">
              Daily Vehicle Cost
            </span>
            <span className="font-display font-black text-3xl sm:text-4xl text-[#0E0F18] block tracking-tight">
              ₹3,200 FIXED
            </span>
            <p className="text-xs text-slate-500 font-medium">
              Includes truck lease, driver, fuel & handling crew.
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[12px] font-mono uppercase tracking-widest text-emerald-700 block font-bold">
              Full Utilization Cost
            </span>
            <span className="font-display font-black text-3xl sm:text-4xl text-emerald-700 block tracking-tight">
              ₹400 / ORDER
            </span>
            <p className="text-xs text-slate-500 font-medium">
              73% cost reduction vs standalone dedicated tempo.
            </p>
          </div>
        </div>
      </section>

      {/* ========================================================
          4. INTRO / LOGISTICS STATEMENT (Oversized Editorial)
          ======================================================== */}
      <section className="py-28 sm:py-40 px-6 sm:px-10 lg:px-16 max-w-[1400px] mx-auto border-b border-black/[0.08]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-5">
            <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-3">
              The Fundamental Problem
            </span>
            <h2 className="editorial-header font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl text-[#0E0F18] leading-[1.08] tracking-tight">
              Every furniture shop shouldn't need its own truck.
            </h2>
          </div>

          <div className="lg:col-span-7 space-y-6 text-lg sm:text-xl text-slate-700 font-normal leading-relaxed">
            <p>
              Today, when an independent furniture showroom sells a single sofa or wardrobe,
              they hire a private tempo for ₹1,500+. The vehicle drives 70% empty, drops off one item,
              and makes a deadhead empty return.
            </p>
            <p className="font-semibold text-[#0E0F18]">
              FurniRoute replaces this fragmented waste with scheduled shared corridors.
              Multiple non-competing retailers in the same market cluster share one 14-ft container vehicle,
              splitting the overhead and paying only for the capacity they actually use.
            </p>
          </div>
        </div>
      </section>

      {/* ========================================================
          5. VISUAL PROCESS MAP — SHOP A, B, C → POOL → ROUTE
          ======================================================== */}
      <section className="process-map-section py-28 sm:py-36 px-6 sm:px-10 lg:px-16 max-w-[1400px] mx-auto border-b border-black/[0.08]">
        <div className="max-w-3xl mb-16">
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-2">
            Supply Chain Architecture
          </span>
          <h2 className="editorial-header font-display font-black text-4xl sm:text-5xl lg:text-6xl text-[#0E0F18] tracking-tight">
            How shared consolidation works.
          </h2>
        </div>

        {/* Elegant Animated SVG Flow Diagram */}
        <div className="bg-white border-2 border-[#0E0F18] p-8 sm:p-14 shadow-[8px_8px_0px_rgba(14,15,24,0.06)] overflow-x-auto">
          <div className="min-w-[800px]">
            <svg viewBox="0 0 950 260" className="w-full h-auto" fill="none">
              {/* Connecting Paths */}
              <path
                className="process-flow-line"
                d="M 160,50 L 260,50 L 260,130 L 320,130"
                stroke="#0E0F18"
                strokeWidth="2.5"
              />
              <path
                className="process-flow-line"
                d="M 160,130 L 320,130"
                stroke="#0E0F18"
                strokeWidth="2.5"
              />
              <path
                className="process-flow-line"
                d="M 160,210 L 260,210 L 260,130 L 320,130"
                stroke="#0E0F18"
                strokeWidth="2.5"
              />
              <path
                className="process-flow-line"
                d="M 460,130 L 520,130"
                stroke="#0E0F18"
                strokeWidth="2.5"
              />
              <path
                className="process-flow-line"
                d="M 660,130 L 720,130"
                stroke="#0E0F18"
                strokeWidth="2.5"
              />
              <path
                className="process-flow-line"
                d="M 860,130 L 920,130"
                stroke="#0E0F18"
                strokeWidth="2.5"
              />

              {/* Shop Nodes */}
              <g transform="translate(10, 25)">
                <rect x="0" y="0" width="150" height="50" fill="#FFFFFF" stroke="#0E0F18" strokeWidth="2" />
                <text x="18" y="30" fontSize="12" fontWeight="bold" fill="#0E0F18">Shop A · Sofa Order</text>
              </g>
              <g transform="translate(10, 105)">
                <rect x="0" y="0" width="150" height="50" fill="#FFFFFF" stroke="#0E0F18" strokeWidth="2" />
                <text x="18" y="30" fontSize="12" fontWeight="bold" fill="#0E0F18">Shop B · Dining Set</text>
              </g>
              <g transform="translate(10, 185)">
                <rect x="0" y="0" width="150" height="50" fill="#FFFFFF" stroke="#0E0F18" strokeWidth="2" />
                <text x="18" y="30" fontSize="12" fontWeight="bold" fill="#0E0F18">Shop C · King Bed</text>
              </g>

              {/* Order Pool Node */}
              <g transform="translate(320, 95)">
                <rect x="0" y="0" width="140" height="70" fill="#FEF08A" stroke="#0E0F18" strokeWidth="2" />
                <text x="25" y="32" fontSize="12" fontWeight="bold" fill="#0E0F18">ORDER POOL</text>
                <text x="20" y="50" fontSize="10" fill="#0E0F18">Volume & Window Check</text>
              </g>

              {/* Smart Consolidation */}
              <g transform="translate(520, 95)">
                <rect x="0" y="0" width="140" height="70" fill="#BBF7D0" stroke="#0E0F18" strokeWidth="2" />
                <text x="22" y="32" fontSize="12" fontWeight="bold" fill="#0E0F18">CONSOLIDATION</text>
                <text x="18" y="50" fontSize="10" fill="#0E0F18">Max 8 Orders (₹400/ea)</text>
              </g>

              {/* 14-ft Vehicle Node */}
              <g transform="translate(720, 95)">
                <rect x="0" y="0" width="140" height="70" fill="#0E0F18" stroke="#0E0F18" strokeWidth="2" />
                <text x="22" y="32" fontSize="12" fontWeight="bold" fill="#FFFFFF">14-FT TRUCK</text>
                <text x="20" y="50" fontSize="10" fill="#10B981">Two Movers Assigned</text>
              </g>
            </svg>
          </div>
        </div>
      </section>

      {/* ========================================================
          6. HOW IT WORKS — NO CARDS! EDITORIAL STORYTELLING WITH HUGE NUMBERS
          ======================================================== */}
      <section id="how-it-works" className="py-28 sm:py-40 px-6 sm:px-10 lg:px-16 max-w-[1400px] mx-auto border-b border-black/[0.08]">
        {/* Section Heading */}
        <div className="max-w-4xl mb-24">
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-3">
            Operating Methodology
          </span>
          <h2 className="editorial-header font-display font-black text-5xl sm:text-6xl lg:text-7xl text-[#0E0F18] tracking-tight">
            From order to doorstep.
          </h2>
          <p className="text-xl text-slate-600 font-normal mt-4">
            Six disciplined steps. No fragmented phone calls, no haggling, no empty vehicle returns.
          </p>
        </div>

        {/* Editorial Rows with Huge 140px Typography Numbers */}
        <div className="space-y-20 lg:space-y-32">
          {[
            {
              num: '01',
              title: 'Orders enter the pool',
              lead: 'Furniture shops submit delivery orders in 60 seconds.',
              detail:
                'Showrooms register the customer delivery address, piece count, readiness time, and delivery window directly via the FurniRoute portal.',
            },
            {
              num: '02',
              title: 'Compatible destinations are matched',
              lead: 'Orders going along the same regional highway spine are clustered.',
              detail:
                'The consolidation engine evaluates geographic delivery corridors (such as Sion-Panvel Highway) to group compatible drops without backtracking.',
            },
            {
              num: '03',
              title: 'Capacity & readiness checked',
              lead: 'Strictly capped at 8 medium orders per 14-ft vehicle.',
              detail:
                'Only orders verified ready for counter pickup are confirmed. Any 9th order automatically queues for the next scheduled corridor run.',
            },
            {
              num: '04',
              title: 'Route is planned & scheduled',
              lead: 'Morning and Afternoon scheduled milk-runs.',
              detail:
                'Vehicles are assigned to standard dispatch blocks: Morning (9 AM–1 PM) and Afternoon (2 PM–6 PM), giving stores clear warehouse loading deadlines.',
            },
            {
              num: '05',
              title: 'Delivery happens with white-glove crew',
              lead: 'Two trained movers handle transit, unboxing, and placement.',
              detail:
                'Customers receive reliable 45-minute arrival slots. The crew brings padded blankets and dollies to protect fine woodwork and upholstery.',
            },
            {
              num: '06',
              title: 'Proof of delivery is captured',
              lead: 'Digital signature, photo inspection, and instant notification.',
              detail:
                'The driver captures customer signature and placed-item condition photos via the driver app. Confirmation reaches the store manager in real-time.',
            },
          ].map((step, idx) => (
            <div
              key={step.num}
              className="process-step-row grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-baseline border-t border-black/[0.08] pt-12 lg:pt-16"
            >
              {/* Huge Number Column */}
              <div className="lg:col-span-4">
                <span className="process-big-num font-display font-black text-7xl sm:text-9xl text-slate-300/80 block leading-none tracking-tighter">
                  {step.num}
                </span>
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 mt-2 block">
                  Stage {step.num} of 06
                </span>
              </div>

              {/* Editorial Content Column */}
              <div className="process-content-col lg:col-span-8 space-y-4">
                <h3 className="font-display font-extrabold text-3xl sm:text-4xl text-[#0E0F18] tracking-tight">
                  {step.title}
                </h3>
                <p className="text-xl sm:text-2xl text-slate-800 font-semibold leading-snug">
                  {step.lead}
                </p>
                <p className="text-base sm:text-lg text-slate-500 font-normal leading-relaxed max-w-2xl">
                  {step.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ========================================================
          7. FULL-WIDTH EDITORIAL BREAK: "FILL THE ROUTE. NOT THE ROAD."
          ======================================================== */}
      <section className="bg-[#0E0F18] text-white py-28 sm:py-40 px-6 sm:px-10 lg:px-16">
        <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="text-xs font-mono uppercase tracking-widest text-emerald-400 font-bold block">
              The Shared Philosophy
            </span>
            <h2 className="font-display font-black text-4xl sm:text-6xl lg:text-7xl text-white tracking-tight leading-[1.04]">
              Fill the route. <br />
              <span className="text-emerald-400 italic">Not the road.</span>
            </h2>
            <p className="text-lg sm:text-xl text-slate-300 font-normal max-w-2xl leading-relaxed">
              When 4 furniture shops share 1 vehicle instead of hiring 4 separate tempos,
              traffic decreases, diesel emissions drop by 75%, and delivery costs fall from ₹1,500 to ₹650 per retailer.
            </p>
          </div>

          <div className="lg:col-span-5 p-8 border-2 border-white/20 bg-white/5 backdrop-blur-sm space-y-6">
            <div className="space-y-1">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400">Navi Mumbai Regional Hub</span>
              <h4 className="font-display font-extrabold text-2xl text-white">Turbhe MIDC Cluster</h4>
            </div>
            <div className="space-y-3 text-sm text-slate-300 border-t border-white/10 pt-4">
              <div className="flex justify-between">
                <span>Daily standalone tempos deployed:</span>
                <span className="font-mono text-rose-400 font-bold">4 Vehicles</span>
              </div>
              <div className="flex justify-between">
                <span>With FurniRoute shared pooling:</span>
                <span className="font-mono text-emerald-400 font-bold">1 Shared Truck</span>
              </div>
              <div className="flex justify-between">
                <span>Empty backhaul kilometers eliminated:</span>
                <span className="font-mono text-white font-bold">68 km / day</span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2 text-base font-bold text-white">
                <span>Total Retailer Freight Saved:</span>
                <span className="text-emerald-400">₹6,800 / day</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          8. ECONOMICS SECTION — GIANT TYPOGRAPHIC SCROLL (NO CARDS)
          ======================================================== */}
      <section
        ref={econSectionRef}
        id="economics"
        className="py-28 sm:py-40 px-6 sm:px-10 lg:px-16 max-w-[1400px] mx-auto border-b border-black/[0.08]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Fixed Cost Anchor */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-32">
            <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block">
              Vehicle Cost Mechanics
            </span>
            <div className="space-y-1">
              <span className="font-display font-black text-6xl sm:text-7xl lg:text-8xl text-[#0E0F18] block tracking-tighter">
                ₹3,200
              </span>
              <span className="font-display font-extrabold text-xl text-slate-500 uppercase tracking-wide block">
                DAILY FIXED VEHICLE COST
              </span>
            </div>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
              One 14-foot container vehicle has a fixed daily operational cost covering vehicle lease, certified driver,
              two trained moving crew, and regional fuel allowance.
            </p>
            <div className="p-5 bg-white border-2 border-[#0E0F18] text-xs font-bold space-y-1">
              <span className="text-emerald-700 block uppercase">Key Principle:</span>
              <span>More utilization = Lower delivery cost per order.</span>
            </div>
          </div>

          {/* Right Column: Giant Horizontal Utilization Tiers */}
          <div className="lg:col-span-7 space-y-8">
            {[
              {
                orders: 2,
                pct: '25% Capacity',
                cost: '₹1,600',
                formula: '₹3,200 ÷ 2 orders',
                status: 'Underutilized · High per-order freight',
                highlight: false,
              },
              {
                orders: 4,
                pct: '50% Capacity',
                cost: '₹800',
                formula: '₹3,200 ÷ 4 orders',
                status: 'Breakeven threshold for solo tempo parity',
                highlight: false,
              },
              {
                orders: 6,
                pct: '75% Capacity',
                cost: '₹533',
                formula: '₹3,200 ÷ 6 orders',
                status: 'Strong route density · 64% freight savings',
                highlight: false,
              },
              {
                orders: 8,
                pct: '100% Full Pool',
                cost: '₹400',
                formula: '₹3,200 ÷ 8 orders',
                status: 'Optimal capacity · 73% savings for furniture retailers',
                highlight: true,
              },
            ].map((tier) => (
              <div
                key={tier.orders}
                onClick={() => setActiveTier(tier.orders)}
                className={`p-8 sm:p-10 border-2 transition-all cursor-pointer ${
                  tier.highlight
                    ? 'border-[#0E0F18] bg-emerald-50 shadow-[6px_6px_0px_#0E0F18]'
                    : activeTier === tier.orders
                    ? 'border-[#0E0F18] bg-white shadow-[4px_4px_0px_#0E0F18]'
                    : 'border-black/[0.1] bg-white hover:border-black/[0.3]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500">
                      {tier.orders} ORDERS · {tier.pct}
                    </span>
                    <div className="flex items-baseline gap-4">
                      <span className="econ-number-display font-display font-black text-4xl sm:text-5xl text-[#0E0F18] tracking-tight">
                        {tier.cost}
                      </span>
                      <span className="text-sm font-semibold text-slate-500">per order</span>
                    </div>
                  </div>

                  <span className="font-mono text-xs font-bold px-3 py-1 bg-[#FAF9F5] border border-black/[0.1] rounded self-start sm:self-auto">
                    {tier.formula}
                  </span>
                </div>
                <p className="text-xs text-slate-600 font-medium mt-4 pt-4 border-t border-black/[0.06]">
                  {tier.status}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================
          9. ROUTE VISUALIZATION SECTION — SION-PANVEL HIGHWAY
          ======================================================== */}
      <section id="routes" className="route-section py-28 sm:py-40 px-6 sm:px-10 lg:px-16 max-w-[1400px] mx-auto border-b border-black/[0.08]">
        <div className="max-w-4xl mb-20">
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-3">
            Physical Logistics Corridor
          </span>
          <h2 className="editorial-header font-display font-black text-4xl sm:text-6xl text-[#0E0F18] tracking-tight">
            The Sion-Panvel delivery corridor.
          </h2>
          <p className="text-lg text-slate-600 font-normal mt-3">
            8 compatible orders sequenced sequentially along 24 kilometers of contiguous highway spine.
          </p>
        </div>

        {/* Animated Waypoint Corridor Visual */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center bg-white border-2 border-[#0E0F18] p-8 sm:p-14 shadow-[8px_8px_0px_rgba(14,15,24,0.06)]">
          {/* Waypoints Sequence List */}
          <div className="lg:col-span-7 space-y-6">
            {[
              {
                stop: 'DEPO',
                area: 'Turbhe MIDC Furniture Depot',
                detail: 'Loading & staging 8 orders from 4 participating retailers',
                time: '09:30 AM',
              },
              {
                stop: '01',
                area: 'Kharghar Sector 19',
                detail: 'Sharma Timber Works · 3-Seater Fabric Recliner Sofa',
                time: '10:15 AM',
              },
              {
                stop: '02',
                area: 'CBD Belapur Sector 15',
                detail: 'Royal Oak Studio · Solid Teakwood Dining Table with 6 Chairs',
                time: '11:00 AM',
              },
              {
                stop: '03',
                area: 'Seawoods West Sector 42',
                detail: 'Urban Teak Crafts · King Size Box Storage Bed',
                time: '11:45 AM',
              },
              {
                stop: '04',
                area: 'Nerul Palm Beach Enclave',
                detail: 'Nilkamal Authorized · 3-Door Sliding Modular Wardrobe',
                time: '12:30 PM',
              },
            ].map((node, i) => (
              <div
                key={node.stop}
                className="flex items-start gap-5 pb-5 border-b border-black/[0.06] last:border-b-0 last:pb-0"
              >
                <span className="w-11 h-11 shrink-0 rounded bg-[#0E0F18] text-white font-mono font-bold text-xs flex items-center justify-center">
                  {node.stop}
                </span>
                <div className="flex-1 space-y-0.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display font-extrabold text-lg text-[#0E0F18]">{node.area}</h4>
                    <span className="font-mono text-xs font-bold text-slate-500">{node.time}</span>
                  </div>
                  <p className="text-xs text-slate-600 font-normal">{node.detail}</p>
                </div>
              </div>
            ))}
          </div>

          {/* SVG Map Path with Animated Vehicle Tracker */}
          <div className="lg:col-span-5 bg-[#FAF9F5] border border-black/[0.1] p-6 rounded-xl relative min-h-[380px] flex items-center justify-center">
            <svg viewBox="0 0 320 380" className="w-full h-full max-h-[360px]" fill="none">
              {/* Route Spine Path */}
              <path
                ref={routeLineRef}
                d="M 60,40 L 160,110 L 120,190 L 220,270 L 180,340"
                stroke="#0E0F18"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Waypoint Markers */}
              <circle cx="60" cy="40" r="8" fill="#0E0F18" />
              <text x="75" y="44" fontSize="11" fontWeight="bold" fill="#0E0F18">Turbhe Hub</text>

              <circle cx="160" cy="110" r="7" fill="#0E0F18" />
              <text x="175" y="114" fontSize="11" fontWeight="bold" fill="#0E0F18">Kharghar</text>

              <circle cx="120" cy="190" r="7" fill="#0E0F18" />
              <text x="135" y="194" fontSize="11" fontWeight="bold" fill="#0E0F18">Belapur</text>

              <circle cx="220" cy="270" r="7" fill="#0E0F18" />
              <text x="235" y="274" fontSize="11" fontWeight="bold" fill="#0E0F18">Seawoods</text>

              <circle cx="180" cy="340" r="8" fill="#10B981" stroke="#0E0F18" strokeWidth="2" />
              <text x="195" y="344" fontSize="11" fontWeight="bold" fill="#0E0F18">Nerul End</text>

              {/* Vehicle SVG Marker */}
              <g ref={vehicleMarkerRef} transform="translate(48, 25)">
                <rect x="0" y="0" width="24" height="24" rx="4" fill="#FEF08A" stroke="#0E0F18" strokeWidth="2" />
                <path d="M 6,12 L 18,12" stroke="#0E0F18" strokeWidth="2" />
              </g>
            </svg>
          </div>
        </div>
      </section>

      {/* ========================================================
          10. SERVICES SECTION — EDITORIAL ROWS (NO ICON CARDS)
          ======================================================== */}
      <section id="services" className="py-28 sm:py-40 px-6 sm:px-10 lg:px-16 max-w-[1400px] mx-auto border-b border-black/[0.08]">
        <div className="max-w-4xl mb-20">
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-3">
            Core Solutions
          </span>
          <h2 className="editorial-header font-display font-black text-4xl sm:text-6xl text-[#0E0F18] tracking-tight">
            Logistics built for bulk furniture.
          </h2>
        </div>

        {/* Large Editorial Rows (Agency Style) */}
        <div className="divide-y-2 divide-[#0E0F18] border-y-2 border-[#0E0F18]">
          {[
            {
              id: '01',
              title: 'Shared Delivery Pooling',
              category: 'Full Milk-Run Capacity',
              desc: 'Consolidate multiple store deliveries into scheduled 14-ft container trucks. Eliminates solo tempo hiring and cuts retailer freight expenses by up to 73%.',
            },
            {
              id: '02',
              title: 'Regional Route Planning',
              category: 'Zero Backtracking',
              desc: 'Contiguous corridor milk-runs engineered along regional arterial spines to ensure vehicles never travel empty or duplicate mileage.',
            },
            {
              id: '03',
              title: 'Smart Order Aggregation',
              category: 'Volumetric Matching',
              desc: 'Our proprietary pooling engine matches customer address proximity, order readiness time, and piece dimensions across participating retail counters.',
            },
            {
              id: '04',
              title: 'Digital Proof of Delivery (POD)',
              category: 'High-Res Audit Trail',
              desc: 'Two-person moving crew captures placed unboxing photos and customer digital signatures via mobile app, preventing scratch disputes.',
            },
          ].map((service, index) => (
            <div
              key={service.id}
              onMouseEnter={() => setHoveredService(index)}
              onMouseLeave={() => setHoveredService(null)}
              className="py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-6 items-baseline group hover:bg-white transition-colors px-4 -mx-4"
            >
              <div className="lg:col-span-2">
                <span className="font-mono text-sm font-bold text-slate-400 block">
                  {service.id} // {service.category}
                </span>
              </div>
              <div className="lg:col-span-5">
                <h3 className="font-display font-extrabold text-2xl sm:text-4xl text-[#0E0F18] group-hover:translate-x-2 transition-transform">
                  {service.title}
                </h3>
              </div>
              <div className="lg:col-span-4">
                <p className="text-sm sm:text-base text-slate-600 font-normal leading-relaxed">
                  {service.desc}
                </p>
              </div>
              <div className="lg:col-span-1 text-right hidden lg:block">
                <ArrowUpRight className="w-6 h-6 text-[#0E0F18] inline-block group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ========================================================
          11. PRODUCT SHOWCASE — THE PROPRIETARY PLATFORM FILM
          ======================================================== */}
      <section id="product" className="py-28 sm:py-40 px-6 sm:px-10 lg:px-16 max-w-[1400px] mx-auto border-b border-black/[0.08]">
        <div className="max-w-4xl mb-16">
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-3">
            Proprietary Software
          </span>
          <h2 className="editorial-header font-display font-black text-4xl sm:text-6xl text-[#0E0F18] tracking-tight">
            Behind every delivery is a smarter operation.
          </h2>
          <p className="text-lg text-slate-600 font-normal mt-3">
            Our dispatch software manages the full lifecycle: order pooling, corridor consolidation, driver execution, and digital audit logs.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex flex-wrap items-center gap-3 mb-8">
          {[
            { key: 'dashboard', label: 'Dispatch Console' },
            { key: 'pool', label: 'Order Pool' },
            { key: 'route', label: 'Corridor Routing' },
            { key: 'driver', label: 'Driver App & POD' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveProductTab(tab.key as any)}
              className={`px-6 py-2.5 font-bold text-sm border-2 transition-all ${
                activeProductTab === tab.key
                  ? 'border-[#0E0F18] bg-[#0E0F18] text-white shadow-[3px_3px_0px_rgba(14,15,24,0.2)]'
                  : 'border-black/[0.15] bg-white text-[#12151A] hover:border-black/[0.4]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Large Product Frame Filling ~80% Screen */}
        <div className="border-2 border-[#0E0F18] bg-[#0E0F18] rounded-2xl p-4 sm:p-8 text-white shadow-[12px_12px_0px_rgba(14,15,24,0.08)]">
          {/* Header Bar */}
          <div className="flex items-center justify-between pb-6 border-b border-white/10 text-xs font-mono text-slate-400">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500" />
              <span className="w-3 h-3 rounded-full bg-amber-500" />
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              <span className="ml-3 font-bold text-white">FurniRoute Operations Suite</span>
            </div>
            <Link href="/app" className="text-emerald-400 font-bold hover:underline flex items-center gap-1">
              <span>Open Application</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Interactive Screen Preview */}
          <div className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <span className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-bold">
                {activeProductTab === 'dashboard' && 'Live Corridor Dispatch'}
                {activeProductTab === 'pool' && 'Volumetric Staging Engine'}
                {activeProductTab === 'route' && 'Milestone Sequencing'}
                {activeProductTab === 'driver' && 'Digital Proof of Delivery'}
              </span>
              <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                {activeProductTab === 'dashboard' && 'Unified delivery command center.'}
                {activeProductTab === 'pool' && 'Multi-store order clustering.'}
                {activeProductTab === 'route' && 'Automated waypoint corridor sequence.'}
                {activeProductTab === 'driver' && 'Signature & photo unboxing sign-off.'}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed font-normal">
                {activeProductTab === 'dashboard' &&
                  'Monitor real-time capacity fill rates, active corridor dispatches, and calculate retailer freight savings on every run.'}
                {activeProductTab === 'pool' &&
                  'Aggregates orders from multiple showrooms into compatible 8-order payloads based on destination corridors and time slots.'}
                {activeProductTab === 'route' &&
                  'Generates milk-run routes along highway spines with scheduled 45-minute arrival slots, ending customer delivery anxiety.'}
                {activeProductTab === 'driver' &&
                  'Driver completes mobile sign-off with customer digital signature and photo proof of undamaged room placement.'}
              </p>
              <div className="pt-2">
                <Link
                  href="/app"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
                >
                  <span>Launch Live Platform</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 bg-slate-900 border border-white/10 rounded-xl p-6 font-mono text-xs text-slate-300 space-y-4">
              <div className="flex justify-between border-b border-white/10 pb-3 text-slate-400">
                <span>SYSTEM STATUS</span>
                <span className="text-emerald-400 font-bold">● ONLINE · 100% UTILIZED</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-2">
                <div className="p-3 bg-black/40 rounded border border-white/5">
                  <span className="text-[10px] text-slate-500 block">ORDERS POOLED</span>
                  <span className="text-lg font-bold text-white">8 Orders</span>
                </div>
                <div className="p-3 bg-black/40 rounded border border-white/5">
                  <span className="text-[10px] text-slate-500 block">CORRIDOR</span>
                  <span className="text-lg font-bold text-white">Sion-Panvel</span>
                </div>
                <div className="p-3 bg-black/40 rounded border border-white/5">
                  <span className="text-[10px] text-slate-500 block">UNIT FREIGHT</span>
                  <span className="text-lg font-bold text-emerald-400">₹400 / ord</span>
                </div>
                <div className="p-3 bg-black/40 rounded border border-white/5">
                  <span className="text-[10px] text-slate-500 block">RETAIL SAVED</span>
                  <span className="text-lg font-bold text-emerald-400">₹6,800</span>
                </div>
              </div>
              <div className="text-[11px] text-slate-400 border-t border-white/10 pt-3">
                Stop 01: Kharghar Sector 19 (Sharma Timber) → Stop 02: Belapur (Royal Oak) → Stop 03: Seawoods (Urban Teak) → Stop 04: Nerul (Nilkamal)
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          12. FOR FURNITURE SHOPS — TAILORED EDITORIAL STATEMENTS
          ======================================================== */}
      <section id="for-shops" className="py-28 sm:py-40 px-6 sm:px-10 lg:px-16 max-w-[1400px] mx-auto border-b border-black/[0.08]">
        <div className="max-w-4xl mb-20">
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-3">
            Target Retailer Value
          </span>
          <h2 className="editorial-header font-display font-black text-4xl sm:text-6xl text-[#0E0F18] tracking-tight">
            Built for shops that deliver every day.
          </h2>
          <p className="text-lg text-slate-600 font-normal mt-3">
            Clear operational advantages for independent showrooms, timber workshops, and regional furniture dealers.
          </p>
        </div>

        {/* 6 Editorial Points with Large Typography */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
          <div className="space-y-3">
            <span className="font-mono text-sm font-bold text-emerald-700 block">01 / CAPACITY</span>
            <h3 className="font-display font-extrabold text-2xl text-[#0E0F18]">
              Pay for space used
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed font-normal">
              Stop hiring an entire 14-ft tempo when your customer's order only occupies 25% of the vehicle bay.
            </p>
          </div>

          <div className="space-y-3">
            <span className="font-mono text-sm font-bold text-emerald-700 block">02 / MARGINS</span>
            <h3 className="font-display font-extrabold text-2xl text-[#0E0F18]">
              ₹650 predictable flat fee
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed font-normal">
              Save up to ₹850 on every delivery compared to standalone tempo stand rates. Protect gross product margins.
            </p>
          </div>

          <div className="space-y-3">
            <span className="font-mono text-sm font-bold text-emerald-700 block">03 / TIME</span>
            <h3 className="font-display font-extrabold text-2xl text-[#0E0F18]">
              Zero haggling phone calls
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed font-normal">
              Book in 60 seconds online. Eliminate daily calls with unpredictable drivers and lock in standard dispatch runs.
            </p>
          </div>

          <div className="space-y-3">
            <span className="font-mono text-sm font-bold text-emerald-700 block">04 / EXPERIENCE</span>
            <h3 className="font-display font-extrabold text-2xl text-[#0E0F18]">
              45-minute delivery windows
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed font-normal">
              Predictable morning and afternoon slots give customers clear deadlines instead of waiting home all day.
            </p>
          </div>

          <div className="space-y-3">
            <span className="font-mono text-sm font-bold text-emerald-700 block">05 / AUDIT</span>
            <h3 className="font-display font-extrabold text-2xl text-[#0E0F18]">
              Digital Proof of Delivery
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed font-normal">
              Unboxing condition photos and customer digital signatures prevent transit scratch disputes before they start.
            </p>
          </div>

          <div className="space-y-3">
            <span className="font-mono text-sm font-bold text-emerald-700 block">06 / CREW</span>
            <h3 className="font-display font-extrabold text-2xl text-[#0E0F18]">
              Two certified movers included
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed font-normal">
              Every shared truck travels with two experienced handlers equipped with quilted blankets, dollies, and straps.
            </p>
          </div>
        </div>
      </section>

      {/* ========================================================
          13. FAQ SECTION — ACCORDION WITH MINIMAL LINES
          ======================================================== */}
      <section id="faq" className="py-28 sm:py-40 px-6 sm:px-10 lg:px-16 max-w-[1400px] mx-auto border-b border-black/[0.08]">
        <div className="max-w-4xl mb-16">
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block mb-3">
            Frequently Asked Questions
          </span>
          <h2 className="editorial-header font-display font-black text-4xl sm:text-6xl text-[#0E0F18] tracking-tight">
            Clear answers for retailers.
          </h2>
        </div>

        {/* Clean Line-Divided Accordion (MuseLogist style) */}
        <div className="max-w-4xl divide-y-2 divide-[#0E0F18] border-y-2 border-[#0E0F18]">
          {[
            {
              q: 'How does shared delivery work?',
              a: 'Instead of hiring an entire vehicle for a single customer drop-off, multiple nearby furniture retailers register deliveries destined for the same regional highway corridor. FurniRoute consolidates compatible orders onto one scheduled 14-ft container truck, splitting the vehicle overhead and reducing per-order delivery costs to ₹650.',
            },
            {
              q: 'How many orders fit in one vehicle?',
              a: 'A standard 14-ft container vehicle holds up to 8 medium-sized furniture orders (such as a 3-seater sofa, a queen-size bed, a 4-seater dining set, or a wardrobe). Large oversized orders are calculated as 2 capacity units to preserve safe loading space.',
            },
            {
              q: 'How are orders grouped?',
              a: 'The engine matches orders along contiguous highway spines (e.g. Sion-Panvel Highway corridor) based on three strict criteria: destination geographic proximity, matching morning or afternoon delivery windows, and confirmed showroom pickup readiness.',
            },
            {
              q: 'What happens when more than 8 compatible orders arrive?',
              a: 'Once the 8-order threshold is met for a scheduled departure, subsequent orders automatically roll into the next sequential corridor run or trigger a second vehicle dispatch once sufficient density is attained. Orders are never overloaded or mixed haphazardly.',
            },
            {
              q: 'How does proof of delivery work?',
              a: 'Upon arrival, the two-person crew unboxes and places the item in the room specified by the customer. The driver captures a high-resolution photograph of the placed item and takes the customer’s digital signature on the driver app. Both the photograph and signature appear immediately in the shop’s portal.',
            },
            {
              q: 'Who is FurniRoute for?',
              a: 'FurniRoute is designed for independent furniture showrooms, timber workshops, and modular furniture retailers located in retail market clusters (such as Turbhe MIDC, Vashi, and Bhiwandi) who deliver regularly to urban and suburban residential customers.',
            },
          ].map((item, idx) => (
            <div key={idx} className="py-8">
              <button
                onClick={() => toggleFaq(idx)}
                className="w-full text-left flex items-center justify-between gap-4 font-display font-extrabold text-xl sm:text-2xl text-[#0E0F18]"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`w-6 h-6 text-[#0E0F18] transition-transform duration-200 shrink-0 ${
                    openFaq === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openFaq === idx && (
                <div className="pt-4 text-base sm:text-lg text-slate-600 leading-relaxed font-normal max-w-3xl">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ========================================================
          14. LARGE FINAL CTA — TACTILE & CINEMATIC
          ======================================================== */}
      <section className="py-28 sm:py-40 px-6 sm:px-10 lg:px-16 max-w-[1400px] mx-auto text-center">
        <div className="max-w-4xl mx-auto space-y-6">
          <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold block">
            Start Delivering Smarter
          </span>
          <h2 className="font-display font-black text-5xl sm:text-7xl lg:text-8xl text-[#0E0F18] tracking-tight leading-[0.98]">
            Your next delivery doesn't need its own truck.
          </h2>
          <p className="text-xl sm:text-2xl text-slate-600 font-normal max-w-2xl mx-auto pt-2">
            Pool compatible orders. Fill the vehicle. Deliver more efficiently across Mumbai and Navi Mumbai.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-5 pt-6">
            <Link
              href="/app"
              className="inline-flex items-center justify-center px-10 py-5 bg-[#0E0F18] text-white font-extrabold text-base border-2 border-[#0E0F18] shadow-[6px_6px_0px_rgba(14,15,24,0.15)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
            >
              Start with FurniRoute
            </Link>

            <Link
              href="/app"
              className="inline-flex items-center justify-center px-9 py-5 bg-white text-[#0E0F18] font-bold text-base border-2 border-[#0E0F18] shadow-[6px_6px_0px_#0E0F18] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
            >
              Explore the Platform →
            </Link>
          </div>

          <p className="text-xs font-mono text-slate-400 font-bold pt-4">
            Active Regional Corridor: Turbhe MIDC · Vashi · Kharghar · Belapur · Seawoods · Nerul
          </p>
        </div>
      </section>

      {/* ========================================================
          15. PREMIUM LOGISTICS FOOTER (Clean Minimalist MuseLogist Style)
          ======================================================== */}
      <footer className="border-t-2 border-[#0E0F18] bg-white py-16 sm:py-24 px-6 sm:px-10 lg:px-16">
        <div className="max-w-[1400px] mx-auto space-y-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 lg:gap-16">
            {/* Wordmark Column */}
            <div className="md:col-span-5 space-y-4">
              <span className="font-display font-black text-3xl tracking-tight text-[#0E0F18] block">
                FurniRoute
              </span>
              <p className="text-sm text-slate-500 max-w-sm leading-relaxed font-normal">
                Shared delivery infrastructure for local furniture retailers.
                Consolidate nearby orders onto scheduled 14-ft delivery routes to reduce freight costs and eliminate empty returns.
              </p>
              <div className="text-xs font-mono text-slate-400 font-bold">
                Turbhe MIDC Furniture Market Corridor · Navi Mumbai, MH 400705
              </div>
            </div>

            {/* Navigation Columns */}
            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 text-sm">
              <div className="space-y-4">
                <span className="font-display font-extrabold text-[#0E0F18] block">Navigation</span>
                <ul className="space-y-3 text-slate-600 font-semibold text-xs sm:text-sm">
                  <li><a href="#services" className="hover:text-[#0E0F18]">Services</a></li>
                  <li><a href="#how-it-works" className="hover:text-[#0E0F18]">How It Works</a></li>
                  <li><a href="#for-shops" className="hover:text-[#0E0F18]">For Shops</a></li>
                  <li><a href="#routes" className="hover:text-[#0E0F18]">Routes</a></li>
                  <li><a href="#economics" className="hover:text-[#0E0F18]">Economics</a></li>
                </ul>
              </div>

              <div className="space-y-4">
                <span className="font-display font-extrabold text-[#0E0F18] block">Product</span>
                <ul className="space-y-3 text-slate-600 font-semibold text-xs sm:text-sm">
                  <li><Link href="/app" className="hover:text-[#0E0F18]">Dispatch Console</Link></li>
                  <li><Link href="/app?tab=orders" className="hover:text-[#0E0F18]">Order Pool</Link></li>
                  <li><Link href="/app?tab=routes" className="hover:text-[#0E0F18]">Route Planning</Link></li>
                  <li><Link href="/app?tab=driver" className="hover:text-[#0E0F18]">Driver App & POD</Link></li>
                  <li><Link href="/login" className="hover:text-[#0E0F18]">Login</Link></li>
                </ul>
              </div>

              <div className="space-y-4">
                <span className="font-display font-extrabold text-[#0E0F18] block">Fleet Spec</span>
                <ul className="space-y-3 text-slate-600 font-semibold text-xs sm:text-sm">
                  <li><span>14-ft Shared Container</span></li>
                  <li><span>8 Medium Orders Max</span></li>
                  <li><span>₹3,200 Fixed Daily Cost</span></li>
                  <li><span className="text-emerald-700 font-bold">₹400 / order at full pool</span></li>
                </ul>
              </div>
            </div>
          </div>

          {/* Bottom Copyright Strip */}
          <div className="pt-8 border-t border-black/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 font-medium">
            <span>© 2026 FurniRoute Logistics Technologies. All rights reserved.</span>
            <div className="flex items-center gap-6">
              <a href="#" className="hover:text-[#0E0F18]">Privacy</a>
              <a href="#" className="hover:text-[#0E0F18]">Terms</a>
              <a href="#faq" className="hover:text-[#0E0F18]">FAQ</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

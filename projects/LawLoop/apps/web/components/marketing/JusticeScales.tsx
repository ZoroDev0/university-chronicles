"use client";

import { useEffect, useId, useRef } from "react";
import gsap from "gsap";

/**
 * Original bronze scales-of-justice illustration (pure SVG, no stock imagery).
 * Colours come from the --bronze-* tokens, so light and dark themes each get
 * their own metal. The beam sways and the pans stay plumb, computed per frame.
 */
const PIVOT = { x: 220, y: 150 };
const ARM = 160;

function Pan({ x, id, grad }: { x: number; id: string; grad: string }) {
  return (
    <g id={id}>
      {/* chains: dashed strokes read as links at this size */}
      <g stroke={`url(#${grad}-chain)`} strokeWidth="1.6" strokeLinecap="round" strokeDasharray="3 2.4" fill="none">
        <line x1={x} y1={PIVOT.y + 4} x2={x - 52} y2={338} />
        <line x1={x} y1={PIVOT.y + 4} x2={x + 52} y2={338} />
        <line x1={x} y1={PIVOT.y + 4} x2={x} y2={333} opacity="0.55" />
      </g>
      <circle cx={x} cy={PIVOT.y + 2} r="4.2" fill="none" stroke={`url(#${grad}-chain)`} strokeWidth="2" />
      <path d={`M${x - 57} 340 C ${x - 46} 381, ${x + 46} 381, ${x + 57} 340 Z`} fill={`url(#${grad}-bowl)`} />
      <ellipse cx={x} cy={340} rx="57" ry="8.5" fill={`url(#${grad}-rim)`} />
      <ellipse cx={x} cy={340.5} rx="50" ry="5.4" fill="var(--bronze-1)" opacity="0.55" />
      <path d={`M${x - 40} 352 C ${x - 26} 368, ${x + 6} 371, ${x + 22} 366`} stroke="var(--bronze-4)" strokeWidth="1.2" opacity="0.45" fill="none" />
    </g>
  );
}

export function JusticeScales({ className, animate = true }: { className?: string; animate?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const g = `js${uid}`;
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !animate) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const beam = svg.querySelector<SVGGElement>(`#${g}-beam`);
    const left = svg.querySelector<SVGGElement>(`#${g}-left`);
    const right = svg.querySelector<SVGGElement>(`#${g}-right`);
    if (!beam || !left || !right) return;

    const state = { deg: -3.2 };
    const render = () => {
      const r = (state.deg * Math.PI) / 180;
      const dy = ARM * Math.sin(r);
      const dx = ARM * (1 - Math.cos(r));
      beam.setAttribute("transform", `rotate(${state.deg} ${PIVOT.x} ${PIVOT.y})`);
      left.setAttribute("transform", `translate(${dx} ${-dy})`);
      right.setAttribute("transform", `translate(${-dx} ${dy})`);
    };
    render();
    const tween = gsap.to(state, { deg: 3.2, duration: 3.4, ease: "sine.inOut", yoyo: true, repeat: -1, onUpdate: render });
    // Only animate while visible: no off-screen SVG repaints competing with scrolling.
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? tween.resume() : tween.pause()));
    io.observe(svg);
    return () => {
      io.disconnect();
      tween.kill();
    };
  }, [animate, g]);

  return (
    <svg ref={svgRef} viewBox="0 0 440 600" className={className} role="img" aria-label="Bronze scales of justice">
      <defs>
        <linearGradient id={`${g}-metal`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" style={{ stopColor: "var(--bronze-1)" }} />
          <stop offset="0.32" style={{ stopColor: "var(--bronze-3)" }} />
          <stop offset="0.5" style={{ stopColor: "var(--bronze-4)" }} />
          <stop offset="0.7" style={{ stopColor: "var(--bronze-2)" }} />
          <stop offset="1" style={{ stopColor: "var(--bronze-1)" }} />
        </linearGradient>
        <linearGradient id={`${g}-beam-grad`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--bronze-4)" }} />
          <stop offset="0.55" style={{ stopColor: "var(--bronze-2)" }} />
          <stop offset="1" style={{ stopColor: "var(--bronze-1)" }} />
        </linearGradient>
        <linearGradient id={`${g}-chain`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--bronze-3)" }} />
          <stop offset="1" style={{ stopColor: "var(--bronze-2)" }} />
        </linearGradient>
        <radialGradient id={`${g}-bowl`} cx="0.38" cy="0.2" r="0.9">
          <stop offset="0" style={{ stopColor: "var(--bronze-4)" }} />
          <stop offset="0.45" style={{ stopColor: "var(--bronze-3)" }} />
          <stop offset="1" style={{ stopColor: "var(--bronze-1)" }} />
        </radialGradient>
        <linearGradient id={`${g}-rim`} x1="0" x2="1">
          <stop offset="0" style={{ stopColor: "var(--bronze-2)" }} />
          <stop offset="0.45" style={{ stopColor: "var(--bronze-4)" }} />
          <stop offset="1" style={{ stopColor: "var(--bronze-2)" }} />
        </linearGradient>
        <radialGradient id={`${g}-orb`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" style={{ stopColor: "var(--bronze-4)" }} />
          <stop offset="1" style={{ stopColor: "var(--bronze-1)" }} />
        </radialGradient>
        <radialGradient id={`${g}-shadow`}>
          <stop offset="0" stopColor="#000" stopOpacity="0.28" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* floor shadow */}
      {/* gradient, not a blur filter: filters re-rasterise on every animated frame */}
      <ellipse cx="220" cy="574" rx="190" ry="16" fill={`url(#${g}-shadow)`} />

      {/* plinth */}
      <rect x="96" y="537" width="248" height="22" rx="4" fill={`url(#${g}-metal)`} />
      <rect x="120" y="514" width="200" height="24" rx="4" fill={`url(#${g}-metal)`} />
      <rect x="150" y="494" width="140" height="21" rx="3" fill={`url(#${g}-metal)`} />
      <g stroke="var(--bronze-4)" strokeWidth="1" opacity="0.5">
        <line x1="100" y1="538" x2="340" y2="538" />
        <line x1="124" y1="515" x2="316" y2="515" />
        <line x1="154" y1="495" x2="286" y2="495" />
      </g>

      {/* column */}
      <rect x="211" y="158" width="18" height="338" rx="4" fill={`url(#${g}-metal)`} />
      {[262, 380].map((y) => (
        <g key={y}>
          <ellipse cx="220" cy={y} rx="16" ry="5.5" fill={`url(#${g}-metal)`} />
          <ellipse cx="220" cy={y - 1.5} rx="13" ry="2.2" fill="var(--bronze-4)" opacity="0.35" />
        </g>
      ))}
      <path d="M196 494 C 205 470, 212 462, 211 444 L 229 444 C 228 462, 235 470, 244 494 Z" fill={`url(#${g}-metal)`} />

      {/* pans hang below the beam ends */}
      <Pan x={PIVOT.x - ARM} id={`${g}-left`} grad={g} />
      <Pan x={PIVOT.x + ARM} id={`${g}-right`} grad={g} />

      {/* beam (rotates around the pivot) */}
      <g id={`${g}-beam`}>
        <path d={`M${PIVOT.x - ARM} 152 Q ${PIVOT.x} 128 ${PIVOT.x + ARM} 152`} stroke={`url(#${g}-beam-grad)`} strokeWidth="7.5" strokeLinecap="round" fill="none" />
        <circle cx={PIVOT.x - ARM} cy="152" r="6.5" fill={`url(#${g}-orb)`} />
        <circle cx={PIVOT.x + ARM} cy="152" r="6.5" fill={`url(#${g}-orb)`} />
        {/* filigree scrolls */}
        <g stroke={`url(#${g}-beam-grad)`} strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M220 152 C 200 178, 168 178, 162 158 C 158 146, 172 140, 178 150" />
          <path d="M220 152 C 240 178, 272 178, 278 158 C 282 146, 268 140, 262 150" />
          <path d="M150 145 C 120 128, 96 140, 100 154" opacity="0.8" />
          <path d="M290 145 C 320 128, 344 140, 340 154" opacity="0.8" />
        </g>
      </g>

      {/* finial */}
      <path d="M213 146 L 220 76 L 227 146 Z" fill={`url(#${g}-metal)`} />
      <circle cx="220" cy="70" r="10" fill={`url(#${g}-orb)`} />
      <circle cx="220" cy="150" r="12" fill={`url(#${g}-orb)`} />
      <circle cx="216.5" cy="146.5" r="3.2" fill="var(--bronze-4)" opacity="0.7" />
    </svg>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { animate, createTimeline, stagger } from "animejs";

export const PRELOAD_DONE_EVENT = "lawloop:preloaded";
const SEEN_KEY = "lawloop_preloaded";

/**
 * Runs before paint: returning visitors (this tab session) and reduced-motion
 * users never see the loader, with no flash.
 */
export const PRELOAD_SKIP_SCRIPT = `(function(){try{if(sessionStorage.getItem('${SEEN_KEY}')==='1'||window.matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.setAttribute('data-preload','skip');}}catch(e){document.documentElement.setAttribute('data-preload','skip');}})();`;

export function preloadSkipped(): boolean {
  return typeof document !== "undefined" && document.documentElement.getAttribute("data-preload") === "skip";
}

const WORD = "LAWLOOP";

export function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (preloadSkipped()) {
      setGone(true);
      window.dispatchEvent(new Event(PRELOAD_DONE_EVENT));
      return;
    }
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* private mode: show every time, harmless */
    }

    const counter = el.querySelector<HTMLElement>("[data-counter]");
    const bar = el.querySelector<HTMLElement>("[data-bar]");
    const progress = { v: 0 };

    const count = animate(progress, {
      v: 100,
      duration: 1500,
      ease: "inOutQuart",
      onUpdate: () => {
        const n = Math.round(progress.v);
        if (counter) counter.textContent = String(n).padStart(3, "0");
        if (bar) bar.style.transform = `scaleX(${progress.v / 100})`;
      },
    });

    const tl = createTimeline({
      defaults: { ease: "outExpo" },
      onComplete: () => {
        // Later mounts in this session (client navigation back to /) skip the loader and intro.
        document.documentElement.setAttribute("data-preload", "skip");
        setGone(true);
        window.dispatchEvent(new Event(PRELOAD_DONE_EVENT));
      },
    });
    tl.add(el.querySelectorAll("[data-letter]"), { translateY: ["110%", "0%"], duration: 900, delay: stagger(55) })
      .add(el.querySelectorAll("[data-meta]"), { opacity: [0, 1], translateY: [8, 0], duration: 600, delay: stagger(80) }, "-=700")
      .add(el.querySelectorAll("[data-letter]"), { translateY: ["0%", "-110%"], duration: 700, ease: "inExpo", delay: stagger(35) }, 1350)
      .add(el, { clipPath: ["inset(0% 0% 0% 0%)", "inset(0% 0% 100% 0%)"], duration: 750, ease: "inOutQuart" }, "-=250");

    return () => {
      count.pause();
      tl.pause();
    };
  }, []);

  if (gone) return null;

  return (
    <div
      ref={root}
      aria-hidden="true"
      className="mk-preloader fixed inset-0 z-[100] flex flex-col justify-between bg-mist-1 px-6 py-7 text-fg-primary md:px-12 md:py-10"
    >
      <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.18em] text-fg-muted">
        <span data-meta style={{ opacity: 0 }}>
          LawLoop
        </span>
        <span data-meta style={{ opacity: 0 }}>
          Loading workspace
        </span>
      </div>

      <div className="flex justify-center">
        <h2 className="mk-display flex text-[clamp(3.4rem,15vw,13rem)]">
          {WORD.split("").map((ch, i) => (
            <span key={i} className="inline-block overflow-hidden">
              <span data-letter className="mk-fade inline-block" style={{ transform: "translateY(110%)" }}>
                {ch}
              </span>
            </span>
          ))}
        </h2>
      </div>

      <div>
        <div className="mb-3 flex items-end justify-between">
          <span data-meta className="text-xs text-fg-muted" style={{ opacity: 0 }}>
            Evidence before answers
          </span>
          <span data-counter className="font-mono text-sm tabular-nums text-fg-primary">
            000
          </span>
        </div>
        <div className="h-px w-full bg-border-strong">
          <div data-bar className="h-px origin-left bg-ember" style={{ transform: "scaleX(0)" }} />
        </div>
      </div>
    </div>
  );
}

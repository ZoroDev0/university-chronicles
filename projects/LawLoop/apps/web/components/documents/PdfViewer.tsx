"use client";

/**
 * Real PDF reader built on PDF.js (via react-pdf).
 *
 * The original uploaded file is the only source of truth: pages are rendered from the
 * PDF itself (streamed with byte-range support from /api/documents/:id/file), never
 * reconstructed from extracted text. Only pages near the viewport are rasterised, so
 * 100+ page agreements stay responsive.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Document, Page, Thumbnail, pdfjs } from "react-pdf";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Expand,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  MoveHorizontal,
  PanelLeft,
  ScanLine,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import "react-pdf/dist/Page/TextLayer.css";
import "react-pdf/dist/Page/AnnotationLayer.css";
import { apiRequest } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { citedSpan, escapeHtml, norm } from "@/lib/pdf-highlight";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

const PAGE_GAP = 16;
const PAD = 24;
const ZOOM_STEPS = [0.5, 0.67, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];

type FitMode = "width" | "page" | "custom";
type Size = { w: number; h: number };
type SearchResponse = { total_matching_pages: number; matches: { page_number: number; snippet: string; match_count: number }[] };

export interface PdfViewerProps {
  documentId: string;
  title: string;
  isScanned?: boolean;
  /** Jump request from outside (citations, clause list). `nonce` lets the same page be requested twice. */
  goToRequest?: { page: number; nonce: number } | null;
  /** Cited passage to highlight in the text layer when it can be matched reliably. */
  highlightQuote?: string;
  onPageChange?: (page: number) => void;
  /** Optional right-hand panel content (clauses, evidence). */
  aside?: React.ReactNode;
}

export default function PdfViewer({ documentId, title, isScanned, goToRequest, highlightQuote, onPageChange, aside }: PdfViewerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const roRef = useRef<ResizeObserver | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const anchor = useRef<{ page: number; frac: number }>({ page: 1, frac: 0 });
  const pendingGoTo = useRef<number | null>(goToRequest?.page ?? null);

  const [numPages, setNumPages] = useState(0);
  const [sizes, setSizes] = useState<Size[]>([]);
  const [box, setBox] = useState<Size>({ w: 0, h: 0 });
  const [mode, setMode] = useState<FitMode>("width");
  const [zoom, setZoom] = useState(1);
  const [current, setCurrent] = useState(1);
  const [range, setRange] = useState<[number, number]>([1, 3]);
  const [pageInput, setPageInput] = useState("1");
  const [leftOpen, setLeftOpen] = useState(false);
  const [leftTab, setLeftTab] = useState<"pages" | "search">("pages");
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const [fullscreen, setFullscreen] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [password, setPassword] = useState<{ cb: (pw: string) => void; wrong: boolean } | null>(null);
  const [pwValue, setPwValue] = useState("");

  const file = useMemo(() => ({ url: `/api/documents/${documentId}/file` }), [documentId]);
  const options = useMemo(
    () => ({ withCredentials: true, standardFontDataUrl: "/pdfjs/standard_fonts/", cMapUrl: "/pdfjs/cmaps/", cMapPacked: true }),
    []
  );
  const dpr = typeof window === "undefined" ? 1 : Math.min(2, window.devicePixelRatio || 1);

  // Thumbnails open by default on wide screens only.
  useEffect(() => {
    setLeftOpen(window.matchMedia("(min-width: 1024px)").matches);
  }, []);

  // Track the viewport box of the scroll area. It only exists once react-pdf has loaded the
  // document, so observe it from a callback ref rather than a mount effect.
  const setScrollEl = useCallback((el: HTMLDivElement | null) => {
    roRef.current?.disconnect();
    scrollRef.current = el;
    if (!el) return;
    const measure = () => setBox((b) => (b.w === el.clientWidth && b.h === el.clientHeight ? b : { w: el.clientWidth, h: el.clientHeight }));
    roRef.current = new ResizeObserver(measure);
    roRef.current.observe(el);
    measure();
  }, []);
  useEffect(() => () => roRef.current?.disconnect(), []);

  /* ------------------------------------------------------------ geometry */
  const factor = useMemo(() => {
    if (!sizes.length || !box.w) return 1;
    const pad = box.w < 640 ? 10 : PAD;
    const avail = Math.max(120, box.w - pad * 2);
    if (mode === "width") return Math.min(4, avail / Math.max(...sizes.map((s) => s.w)));
    if (mode === "page") {
      const s = sizes[Math.max(0, current - 1)] ?? sizes[0];
      return Math.min(avail / s.w, Math.max(120, box.h - pad * 2) / s.h);
    }
    return zoom;
  }, [sizes, box, mode, zoom, current]);

  const offsets = useMemo(() => {
    const out: number[] = [];
    let y = PAD;
    for (const s of sizes) {
      out.push(y);
      y += s.h * factor + PAGE_GAP;
    }
    out.push(y - PAGE_GAP + PAD); // total height
    return out;
  }, [sizes, factor]);

  const pageAt = useCallback(
    (y: number) => {
      let lo = 0;
      let hi = sizes.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (offsets[mid] <= y) lo = mid;
        else hi = mid - 1;
      }
      return lo + 1;
    },
    [offsets, sizes.length]
  );

  const syncFromScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el || !sizes.length) return;
    const top = el.scrollTop;
    const probe = top + el.clientHeight * 0.35;
    const p = pageAt(probe);
    const h = sizes[p - 1].h * factor;
    anchor.current = { page: p, frac: Math.min(1, Math.max(0, (top - offsets[p - 1]) / h)) };
    setCurrent((c) => (c === p ? c : p));
    const first = Math.max(1, pageAt(top - el.clientHeight) );
    const last = Math.min(sizes.length, pageAt(top + el.clientHeight * 2));
    setRange((r) => (r[0] === first && r[1] === last ? r : [first, last]));
  }, [sizes, factor, offsets, pageAt]);

  const scrollToPage = useCallback(
    (page: number, smooth = false) => {
      const el = scrollRef.current;
      if (!el || !sizes.length) {
        pendingGoTo.current = page;
        return;
      }
      const p = Math.min(Math.max(1, page), sizes.length);
      el.scrollTo({ top: offsets[p - 1] - 8, behavior: smooth ? "smooth" : "auto" });
    },
    [offsets, sizes.length]
  );

  // Keep the reading position when the zoom factor changes.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || !sizes.length) return;
    if (pendingGoTo.current != null) {
      const p = pendingGoTo.current;
      pendingGoTo.current = null;
      scrollToPage(p);
    } else {
      const { page, frac } = anchor.current;
      el.scrollTop = offsets[page - 1] + frac * sizes[page - 1].h * factor;
    }
    syncFromScroll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [factor, sizes]);

  useEffect(() => {
    setPageInput(String(current));
    onPageChange?.(current);
  }, [current, onPageChange]);

  useEffect(() => {
    if (goToRequest) scrollToPage(goToRequest.page, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goToRequest?.nonce]);

  /* ------------------------------------------------------------ loading */
  const onLoadSuccess = useCallback(async (pdf: PDFDocumentProxy) => {
    setLoadError(null);
    setPassword(null);
    setNumPages(pdf.numPages);
    const all: Size[] = [];
    // Page geometry only (no rendering); cheap even for long documents.
    for (let i = 1; i <= pdf.numPages; i += 25) {
      const batch = await Promise.all(
        Array.from({ length: Math.min(25, pdf.numPages - i + 1) }, (_, k) =>
          pdf.getPage(i + k).then((pg) => {
            const v = pg.getViewport({ scale: 1 });
            return { w: v.width, h: v.height };
          })
        )
      );
      all.push(...batch);
    }
    setSizes(all);
  }, []);

  /* ------------------------------------------------------------ search */
  useEffect(() => {
    const t = setTimeout(() => setTerm(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);

  const { data: results, isFetching: searching } = useQuery<SearchResponse>({
    queryKey: ["document-search", documentId, term],
    queryFn: () => apiRequest<SearchResponse>(`/api/documents/${documentId}/search?q=${encodeURIComponent(term)}`),
    enabled: term.length >= 2,
    staleTime: 60_000,
  });

  const quoteNorm = useMemo(() => (highlightQuote ? norm(highlightQuote) : ""), [highlightQuote]);
  const termRe = useMemo(
    () => (term.length >= 2 ? new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi") : null),
    [term]
  );
  const textRenderer = useCallback(
    ({ str }: { str: string }) => {
      if (quoteNorm) {
        const span = citedSpan(str, quoteNorm);
        if (span) {
          const [a, b] = span;
          return `${escapeHtml(str.slice(0, a))}<mark class="pdf-cite">${escapeHtml(str.slice(a, b))}</mark>${escapeHtml(str.slice(b))}`;
        }
      }
      const safe = escapeHtml(str);
      if (termRe) return safe.replace(termRe, '<mark class="pdf-hit">$1</mark>');
      return safe;
    },
    [quoteNorm, termRe]
  );

  /* ------------------------------------------------------------ controls */
  const zoomBy = (dir: 1 | -1) => {
    const f = factor;
    const next = dir > 0 ? ZOOM_STEPS.find((z) => z > f + 0.01) ?? ZOOM_STEPS[ZOOM_STEPS.length - 1] : [...ZOOM_STEPS].reverse().find((z) => z < f - 0.01) ?? ZOOM_STEPS[0];
    setZoom(next);
    setMode("custom");
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void rootRef.current?.requestFullscreen?.();
  };
  useEffect(() => {
    const on = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  const openSearch = () => {
    setLeftOpen(true);
    setLeftTab("search");
    requestAnimationFrame(() => searchInputRef.current?.focus());
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
      e.preventDefault();
      openSearch();
    } else if ((e.ctrlKey || e.metaKey) && (e.key === "=" || e.key === "+")) {
      e.preventDefault();
      zoomBy(1);
    } else if ((e.ctrlKey || e.metaKey) && e.key === "-") {
      e.preventDefault();
      zoomBy(-1);
    }
  };

  const total = numPages || 0;
  const iconBtn =
    "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-fg-secondary transition-colors hover:bg-recessed hover:text-fg-primary disabled:pointer-events-none disabled:opacity-35";

  return (
    <div
      ref={rootRef}
      onKeyDown={onKeyDown}
      className={cn("relative flex min-h-0 flex-1 flex-col bg-canvas", fullscreen && "h-screen")}
      aria-label={`PDF viewer: ${title}`}
    >
      {/* Toolbar */}
      <div className="flex h-12 shrink-0 items-center gap-0.5 border-b border-border-hairline px-1.5 sm:gap-1 md:px-3" role="toolbar" aria-label="Viewer controls">
        <button type="button" className={cn(iconBtn, leftOpen && leftTab === "pages" && "bg-recessed text-fg-primary")} onClick={() => { setLeftTab("pages"); setLeftOpen((o) => !(o && leftTab === "pages")); }} aria-label="Toggle page thumbnails" aria-pressed={leftOpen && leftTab === "pages"} title="Pages">
          <PanelLeft className="h-[18px] w-[18px]" />
        </button>
        <button type="button" className={cn(iconBtn, leftOpen && leftTab === "search" && "bg-recessed text-fg-primary")} onClick={openSearch} aria-label="Search in document" title="Search (Ctrl+F)">
          <Search className="h-[17px] w-[17px]" />
        </button>

        <span className="mx-1 hidden h-5 w-px bg-border-hairline sm:block" />

        <button type="button" className={iconBtn} onClick={() => scrollToPage(current - 1, true)} disabled={current <= 1} aria-label="Previous page">
          <ChevronLeft className="h-[18px] w-[18px]" />
        </button>
        <form
          className="flex items-center gap-1.5 text-[13px] text-fg-secondary"
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(pageInput);
            if (Number.isFinite(n) && n >= 1) scrollToPage(Math.min(n, total));
          }}
        >
          <label htmlFor="pdf-page" className="sr-only">Page number</label>
          <input
            id="pdf-page"
            inputMode="numeric"
            value={pageInput}
            onChange={(e) => setPageInput(e.target.value.replace(/\D/g, ""))}
            onBlur={() => setPageInput(String(current))}
            className="h-8 w-11 rounded-md border border-border-hairline bg-surface text-center font-mono text-[12.5px] text-fg-primary focus:border-fg-secondary focus:outline-none"
          />
          <span className="whitespace-nowrap font-mono text-[12.5px]">/ {total || "–"}</span>
        </form>
        <button type="button" className={iconBtn} onClick={() => scrollToPage(current + 1, true)} disabled={!total || current >= total} aria-label="Next page">
          <ChevronRight className="h-[18px] w-[18px]" />
        </button>

        <div className="ml-auto flex items-center gap-0.5">
          <button type="button" className={iconBtn} onClick={() => zoomBy(-1)} aria-label="Zoom out" title="Zoom out">
            <ZoomOut className="h-[17px] w-[17px]" />
          </button>
          <span className="hidden w-12 text-center font-mono text-[12px] text-fg-secondary sm:inline" aria-live="polite">
            {Math.round(factor * 100)}%
          </span>
          <button type="button" className={iconBtn} onClick={() => zoomBy(1)} aria-label="Zoom in" title="Zoom in">
            <ZoomIn className="h-[17px] w-[17px]" />
          </button>
          <button type="button" className={cn(iconBtn, "hidden sm:inline-flex", mode === "width" && "bg-recessed text-fg-primary")} onClick={() => setMode("width")} aria-label="Fit to width" aria-pressed={mode === "width"} title="Fit to width">
            <MoveHorizontal className="h-[17px] w-[17px]" />
          </button>
          <button type="button" className={cn(iconBtn, "hidden sm:inline-flex", mode === "page" && "bg-recessed text-fg-primary")} onClick={() => setMode("page")} aria-label="Fit to page" aria-pressed={mode === "page"} title="Fit to page">
            <Expand className="h-[16px] w-[16px]" />
          </button>
          <span className="mx-1 hidden h-5 w-px bg-border-hairline sm:block" />
          <a href={`/api/documents/${documentId}/file?download=1`} className={cn(iconBtn, "hidden sm:inline-flex")} aria-label="Download original PDF" title="Download original">
            <Download className="h-[17px] w-[17px]" />
          </a>
          <button type="button" className={cn(iconBtn, "hidden sm:inline-flex")} onClick={toggleFullscreen} aria-label={fullscreen ? "Exit full screen" : "Full screen"} title={fullscreen ? "Exit full screen" : "Full screen"}>
            {fullscreen ? <Minimize2 className="h-[17px] w-[17px]" /> : <Maximize2 className="h-[17px] w-[17px]" />}
          </button>
        </div>
      </div>

      {isScanned && (
        <div className="flex shrink-0 items-start gap-2.5 border-b border-border-hairline bg-recessed/50 px-4 py-2.5 text-[12.5px] leading-relaxed text-fg-secondary">
          <ScanLine className="mt-0.5 h-4 w-4 shrink-0 text-fg-muted" />
          <p>
            This PDF looks scanned: its pages are images without a text layer. You can read it here, but LawLoop does not run OCR,
            so its text cannot be searched, selected, cited or used to answer questions.
          </p>
        </div>
      )}

      <div className="relative flex min-h-0 flex-1">
        <Document
          file={file}
          options={options}
          onLoadSuccess={onLoadSuccess}
          onLoadError={(err) => setLoadError(err?.message || "The PDF could not be loaded.")}
          onSourceError={(err) => setLoadError(err?.message || "The PDF could not be loaded.")}
          onPassword={(cb: (pw: string) => void, reason: number) => setPassword({ cb, wrong: reason === 2 })}
          onItemClick={({ pageNumber }) => {
            scrollToPage(pageNumber, true);
            if (window.matchMedia("(max-width: 1023px)").matches) setLeftOpen(false);
          }}
          loading={<CenterNote icon={<Loader2 className="h-5 w-5 animate-spin" />} text="Opening the original PDF…" />}
          error={<span />}
          noData={<span />}
          className="flex min-h-0 flex-1"
        >
          {/* Left panel: thumbnails / search */}
          {leftOpen && (
            <aside
              className="absolute inset-y-0 left-0 z-20 flex w-[min(260px,80vw)] flex-col border-r border-border-hairline bg-canvas shadow-[var(--shadow-float)] lg:static lg:w-[208px] lg:shadow-none"
              aria-label={leftTab === "pages" ? "Page thumbnails" : "Search results"}
            >
              <div className="flex h-10 shrink-0 items-center gap-1 border-b border-border-hairline px-2" role="tablist">
                {(["pages", "search"] as const).map((t) => (
                  <button
                    key={t}
                    role="tab"
                    aria-selected={leftTab === t}
                    type="button"
                    onClick={() => (t === "search" ? openSearch() : setLeftTab(t))}
                    className={cn("h-7 rounded-md px-2.5 text-[12px] capitalize transition-colors", leftTab === t ? "bg-recessed text-fg-primary" : "text-fg-muted hover:text-fg-primary")}
                  >
                    {t}
                  </button>
                ))}
                <button type="button" onClick={() => setLeftOpen(false)} className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded-md text-fg-muted hover:bg-recessed lg:hidden" aria-label="Close panel">
                  <X className="h-4 w-4" />
                </button>
              </div>

              {leftTab === "pages" ? (
                <ThumbList count={total} current={current} sizes={sizes} />
              ) : (
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="p-2">
                    <label htmlFor="pdf-search" className="sr-only">Search text in this PDF</label>
                    <input
                      ref={searchInputRef}
                      id="pdf-search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Find in document"
                      className="h-9 w-full rounded-lg border border-border-hairline bg-surface px-3 text-[13px] text-fg-primary placeholder:text-fg-muted focus:border-fg-secondary focus:outline-none"
                    />
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
                    {term.length < 2 ? (
                      <p className="px-1 pt-1 text-[12px] leading-relaxed text-fg-muted">Type at least two characters. Matches are highlighted on the page.</p>
                    ) : searching && !results ? (
                      <p className="px-1 pt-1 text-[12px] text-fg-muted">Searching…</p>
                    ) : results && results.matches.length ? (
                      <>
                        <p className="px-1 pb-1.5 text-[11px] text-fg-muted">
                          {results.total_matching_pages} page{results.total_matching_pages === 1 ? "" : "s"} match
                        </p>
                        <ul className="space-y-px">
                          {results.matches.map((m) => (
                            <li key={m.page_number}>
                              <button
                                type="button"
                                onClick={() => {
                                  scrollToPage(m.page_number, true);
                                  if (window.matchMedia("(max-width: 1023px)").matches) setLeftOpen(false);
                                }}
                                className={cn("w-full rounded-md px-2 py-2 text-left transition-colors hover:bg-recessed", m.page_number === current && "bg-recessed")}
                              >
                                <span className="flex items-baseline justify-between font-mono text-[11px] text-fg-secondary">
                                  <span>Page {m.page_number}</span>
                                  <span className="text-fg-muted">{m.match_count}×</span>
                                </span>
                                <span className="mt-0.5 line-clamp-2 block text-[12px] leading-snug text-fg-muted">{m.snippet}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : (
                      <p className="px-1 pt-1 text-[12px] text-fg-muted">No matches in the document’s text layer.</p>
                    )}
                  </div>
                </div>
              )}
            </aside>
          )}

          {/* Pages */}
          <div ref={setScrollEl} onScroll={syncFromScroll} className="relative min-w-0 flex-1 overflow-auto bg-recessed/60" tabIndex={0} aria-label="Document pages">
            {sizes.length > 0 && (
              <div className="relative mx-auto" style={{ height: offsets[offsets.length - 1], width: Math.max(...sizes.map((s) => s.w)) * factor + (box.w < 640 ? 20 : PAD * 2), minWidth: "100%" }}>
                {sizes.map((s, i) => {
                  const n = i + 1;
                  const w = s.w * factor;
                  const h = s.h * factor;
                  const live = n >= range[0] && n <= range[1];
                  return (
                    <div
                      key={n}
                      data-page={n}
                      className="absolute left-1/2 -translate-x-1/2 overflow-hidden bg-white shadow-[0_1px_2px_rgb(0_0_0/0.12),0_4px_18px_rgb(0_0_0/0.08)]"
                      style={{ top: offsets[i], width: w, height: h }}
                      aria-label={`Page ${n} of ${total}`}
                    >
                      {live ? (
                        <Page
                          pageNumber={n}
                          width={w}
                          devicePixelRatio={dpr}
                          customTextRenderer={textRenderer}
                          loading={<PagePlaceholder n={n} />}
                          renderAnnotationLayer
                          renderTextLayer
                        />
                      ) : (
                        <PagePlaceholder n={n} />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Document>

        {aside}

        {loadError && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-canvas p-6">
            <div className="max-w-sm text-center">
              <p className="text-[15px] font-medium text-fg-primary">This PDF could not be displayed</p>
              <p className="mt-2 text-[13px] leading-relaxed text-fg-secondary">
                {/missing/i.test(loadError) || /404/.test(loadError)
                  ? "The original file is missing from storage."
                  : "The file may be damaged or use features the browser viewer cannot render."}{" "}
                You can still download it.
              </p>
              <a href={`/api/documents/${documentId}/file?download=1`} className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-strong px-3 text-[13px] text-fg-primary hover:bg-recessed">
                <Download className="h-3.5 w-3.5" /> Download original
              </a>
            </div>
          </div>
        )}

        {password && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-canvas/95 p-6">
            <form
              className="w-full max-w-xs"
              onSubmit={(e) => {
                e.preventDefault();
                password.cb(pwValue);
                setPwValue("");
              }}
            >
              <Lock className="h-5 w-5 text-fg-muted" />
              <p className="mt-3 text-[15px] font-medium text-fg-primary">This PDF is password-protected</p>
              <p className="mt-1 text-[13px] text-fg-secondary">
                {password.wrong ? "That password was not accepted. Try again." : "Enter its password to view it. The password stays in your browser."}
              </p>
              <label htmlFor="pdf-password" className="sr-only">PDF password</label>
              <input
                id="pdf-password"
                type="password"
                autoFocus
                value={pwValue}
                onChange={(e) => setPwValue(e.target.value)}
                className="mt-4 h-10 w-full rounded-lg border border-border-hairline bg-surface px-3 text-sm focus:border-fg-secondary focus:outline-none"
              />
              <button type="submit" className="mt-3 inline-flex h-9 w-full items-center justify-center rounded-lg bg-ink text-[13px] font-medium text-fg-on-ink">
                Open
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

function CenterNote({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex flex-1 items-center justify-center gap-2 text-[13px] text-fg-muted">
      {icon}
      {text}
    </div>
  );
}

function PagePlaceholder({ n }: { n: number }) {
  return <div className="flex h-full w-full items-center justify-center font-mono text-[11px] text-neutral-400">{n}</div>;
}

/** Thumbnail column; each thumbnail is rasterised only when it scrolls into view. */
function ThumbList({ count, current, sizes }: { count: number; current: number; sizes: Size[] }) {
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    listRef.current?.querySelector(`[data-thumb="${current}"]`)?.scrollIntoView({ block: "nearest" });
  }, [current]);
  return (
    <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
      <ol className="space-y-3">
        {Array.from({ length: count }, (_, i) => (
          <ThumbItem key={i} n={i + 1} active={current === i + 1} ratio={sizes[i] ? sizes[i].h / sizes[i].w : 1.294} root={listRef} />
        ))}
      </ol>
    </div>
  );
}

const THUMB_W = 112;

function ThumbItem({ n, active, ratio, root }: { n: number; active: boolean; ratio: number; root: React.RefObject<HTMLDivElement | null> }) {
  const ref = useRef<HTMLLIElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setSeen(true), {
      root: root.current,
      rootMargin: "300px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [root, seen]);
  return (
    <li ref={ref} data-thumb={n} className="flex flex-col items-center gap-1">
      <div
        className={cn("overflow-hidden bg-white ring-offset-2 ring-offset-canvas transition-shadow", active ? "ring-2 ring-fg-primary" : "ring-1 ring-border-hairline hover:ring-border-strong")}
        style={{ width: THUMB_W, height: THUMB_W * ratio }}
      >
        {seen && <Thumbnail pageNumber={n} width={THUMB_W} loading={null} />}
      </div>
      <span className={cn("font-mono text-[10.5px]", active ? "text-fg-primary" : "text-fg-muted")} aria-current={active ? "page" : undefined}>
        {n}
      </span>
    </li>
  );
}

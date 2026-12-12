/**
 * Procedural "glass pancreas" hero visual (canvas 2D, no assets):
 * a translucent organ with a deep-blue core, branching vessels and speckles, floating in a field of
 * pink/white fibres with blue nodes. The organ is pre-rendered to an offscreen canvas on resize and
 * animated by transform; fibres and particles are drawn every frame. Respects prefers-reduced-motion.
 */
interface Fiber { x: number; y: number; len: number; w: number; speed: number; phase: number; depth: number; hue: string; nodes: number[] }
interface Mote { x: number; y: number; r: number; vx: number; vy: number; a: number }

function rand(seed: number): () => number {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export class OrganScene {
  private ctx: CanvasRenderingContext2D;
  private organ?: HTMLCanvasElement;
  private fibers: Fiber[] = [];
  private motes: Mote[] = [];
  private w = 0;
  private h = 0;
  private dpr = 1;
  private raf = 0;
  private t0 = performance.now();
  private pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  private scroll = 0;
  private ro?: ResizeObserver;
  private readonly reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    this.ctx = ctx;
  }

  start(): void {
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.canvas);
    this.resize();
    const loop = () => {
      this.draw((performance.now() - this.t0) / 1000);
      this.raf = requestAnimationFrame(loop);
    };
    if (this.reduced) this.draw(0);
    else this.raf = requestAnimationFrame(loop);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
  }

  /** pointer in -1..1 */
  setPointer(x: number, y: number): void {
    this.pointer.tx = x;
    this.pointer.ty = y;
  }

  /** 0 (top) .. 1 (hero scrolled away) */
  setScroll(p: number): void {
    this.scroll = p;
    if (this.reduced) this.draw(0);
  }

  private resize(): void {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = r.width;
    this.h = r.height;
    this.canvas.width = Math.round(r.width * this.dpr);
    this.canvas.height = Math.round(r.height * this.dpr);
    this.build();
  }

  private build(): void {
    const rnd = rand(42);
    const n = Math.round(Math.min(90, (this.w * this.h) / 14000));
    this.fibers = Array.from({ length: n }, () => ({
      x: rnd() * this.w * 1.4 - this.w * 0.2,
      y: rnd() * this.h * 1.4 - this.h * 0.2,
      len: 120 + rnd() * 420,
      w: 0.6 + rnd() * 2.6,
      speed: 4 + rnd() * 10,
      phase: rnd() * Math.PI * 2,
      depth: rnd(),
      hue: rnd() < 0.62 ? '236,150,190' : rnd() < 0.5 ? '255,255,255' : '190,200,240',
      nodes: Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => rnd()),
    }));
    this.motes = Array.from({ length: 70 }, () => ({
      x: rnd() * this.w, y: rnd() * this.h, r: 0.8 + rnd() * 2.2,
      vx: (rnd() - 0.5) * 6, vy: (rnd() - 0.5) * 6, a: 0.35 + rnd() * 0.5,
    }));
    this.organ = this.renderOrgan(Math.min(this.w < 700 ? this.w * 0.82 : this.w * 0.46, this.h * 0.95, 760));
  }

  /** Outline of a stylised pancreas: bulbous head, curved body, tapering tail. */
  private organPath(ctx: CanvasRenderingContext2D, s: number, wobble = 0): void {
    // Closed parametric outline: x follows cos(θ) along the long axis, the half-width tapers from a
    // bulbous head (left) to a narrow tail (right), and a gentle bend curves the body. Because the
    // vertical term is sin(θ)·halfWidth, both ends close smoothly (no flat caps).
    const N = 220;
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * Math.PI * 2;
      const ux = Math.cos(th); // -1 = head, +1 = tail
      const hw = s * (0.15 * (1 - ux) / 2 + 0.055 + 0.075 * Math.exp(-Math.pow((ux + 0.72) / 0.3, 2)));
      const bend = s * (0.085 * Math.sin((ux + 0.15) * Math.PI * 0.9) - 0.02);
      const lobe = 1 + 0.045 * Math.sin(th * 5 + wobble) + 0.025 * Math.sin(th * 9 + 1.7);
      const x = ux * s * 0.5 * (1 + 0.04 * Math.sin(th * 3));
      const y = Math.sin(th) * hw * lobe + bend;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  private renderOrgan(size: number): HTMLCanvasElement {
    const pad = size * 0.35;
    const c = document.createElement('canvas');
    const W = size + pad * 2;
    c.width = Math.round(W * this.dpr);
    c.height = Math.round(W * this.dpr);
    const g = c.getContext('2d')!;
    g.scale(this.dpr, this.dpr);
    g.translate(W / 2, W / 2);
    g.rotate(-0.32);
    const rnd = rand(7);

    // outer halo
    g.save();
    g.filter = `blur(${size * 0.05}px)`;
    this.organPath(g, size * 1.06);
    g.fillStyle = 'rgba(205,225,250,0.55)';
    g.fill();
    g.restore();

    // glass body
    this.organPath(g, size);
    const body = g.createLinearGradient(-size / 2, -size / 3, size / 2, size / 3);
    body.addColorStop(0, 'rgba(236,244,255,0.92)');
    body.addColorStop(0.5, 'rgba(200,222,248,0.78)');
    body.addColorStop(1, 'rgba(225,236,252,0.85)');
    g.fillStyle = body;
    g.fill();

    g.save();
    this.organPath(g, size * 0.985);
    g.clip();
    // deep blue core
    g.filter = `blur(${size * 0.035}px)`;
    const core = g.createRadialGradient(-size * 0.02, size * 0.0, size * 0.02, 0, 0, size * 0.42);
    core.addColorStop(0, 'rgba(20,55,140,0.95)');
    core.addColorStop(0.35, 'rgba(40,110,190,0.8)');
    core.addColorStop(0.7, 'rgba(90,180,225,0.45)');
    core.addColorStop(1, 'rgba(150,210,240,0)');
    g.fillStyle = core;
    g.beginPath();
    g.ellipse(-size * 0.05, -size * 0.01, size * 0.46, size * 0.17, 0.05, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(70,170,215,0.45)';
    g.beginPath();
    g.ellipse(size * 0.25, -size * 0.06, size * 0.16, size * 0.07, -0.2, 0, Math.PI * 2);
    g.fill();
    g.filter = 'none';

    // branching vessels
    const branch = (x: number, y: number, a: number, len: number, wdt: number, depth: number) => {
      if (depth <= 0 || len < 2) return;
      const nx = x + Math.cos(a) * len;
      const ny = y + Math.sin(a) * len;
      g.strokeStyle = `rgba(${90 + depth * 8},${70 + depth * 6},${210},${0.25 + depth * 0.07})`;
      g.lineWidth = wdt;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo((x + nx) / 2 + (rnd() - 0.5) * len * 0.5, (y + ny) / 2 + (rnd() - 0.5) * len * 0.5, nx, ny);
      g.stroke();
      const k = rnd() < 0.7 ? 2 : 3;
      for (let i = 0; i < k; i++) branch(nx, ny, a + (rnd() - 0.5) * 1.5, len * (0.62 + rnd() * 0.18), wdt * 0.68, depth - 1);
    };
    g.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const vx = -size * 0.36 + (i / 11) * size * 0.7 + (rnd() - 0.5) * size * 0.05;
      branch(vx, (rnd() - 0.5) * size * 0.08, rnd() * Math.PI * 2, size * (0.05 + rnd() * 0.04), 1.7, 6);
    }
    // speckles
    for (let i = 0; i < 520; i++) {
      const x = (rnd() - 0.5) * size;
      const y = (rnd() - 0.5) * size * 0.5;
      g.fillStyle = rnd() < 0.7 ? `rgba(255,255,255,${0.3 + rnd() * 0.5})` : `rgba(40,70,170,${0.3 + rnd() * 0.5})`;
      g.beginPath();
      g.arc(x, y, 0.4 + rnd() * 1.3, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();

    // rim light + specular highlight
    this.organPath(g, size);
    g.strokeStyle = 'rgba(255,255,255,0.75)';
    g.lineWidth = 2.2;
    g.stroke();
    g.save();
    g.filter = `blur(${size * 0.02}px)`;
    const spec = g.createRadialGradient(-size * 0.3, -size * 0.14, 0, -size * 0.3, -size * 0.14, size * 0.22);
    spec.addColorStop(0, 'rgba(255,255,255,0.75)');
    spec.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = spec;
    g.beginPath();
    g.ellipse(-size * 0.3, -size * 0.14, size * 0.22, size * 0.08, -0.2, 0, Math.PI * 2);
    g.fill();
    g.restore();
    return c;
  }

  private drawFiber(f: Fiber, t: number, front: boolean): void {
    const ctx = this.ctx;
    const ang = -0.62 + Math.sin(f.phase) * 0.12;
    const drift = (t * f.speed) % (this.h * 1.6);
    const px = this.pointer.x * 18 * (front ? 1.6 : 0.6) * (0.5 + f.depth);
    const py = this.pointer.y * 12 * (front ? 1.6 : 0.6) - this.scroll * 140 * (0.4 + f.depth);
    const x = f.x + px + Math.cos(ang) * drift * 0.15;
    const y = ((f.y - drift + this.h * 1.6) % (this.h * 1.6)) - this.h * 0.3 + py;
    const dx = Math.cos(ang) * f.len;
    const dy = Math.sin(ang) * f.len;
    const grd = ctx.createLinearGradient(x, y, x + dx, y + dy);
    const a = front ? 0.75 : 0.45 + f.depth * 0.3;
    grd.addColorStop(0, `rgba(${f.hue},0)`);
    grd.addColorStop(0.5, `rgba(${f.hue},${a})`);
    grd.addColorStop(1, `rgba(${f.hue},0)`);
    ctx.strokeStyle = grd;
    ctx.lineWidth = f.w * (front ? 1.8 : 1);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
    for (const n of f.nodes) {
      const k = (n + t * 0.02 * f.speed / 10) % 1;
      ctx.fillStyle = 'rgba(52,96,214,0.85)';
      ctx.beginPath();
      ctx.arc(x + dx * k, y + dy * k, 1.4 + f.w * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private draw(t: number): void {
    const { ctx, w, h } = this;
    if (!w || !h) return;
    this.pointer.x += (this.pointer.tx - this.pointer.x) * 0.06;
    this.pointer.y += (this.pointer.ty - this.pointer.y) * 0.06;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#e9eaee');
    bg.addColorStop(0.55, '#dfe1e7');
    bg.addColorStop(1, '#e7e5ea');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (const f of this.fibers) if (f.depth < 0.8) this.drawFiber(f, t, false);
    for (const m of this.motes) {
      const x = (m.x + m.vx * t + w) % w;
      const y = (m.y + m.vy * t - this.scroll * 60 + h) % h;
      ctx.fillStyle = `rgba(60,110,220,${m.a})`;
      ctx.beginPath();
      ctx.arc(x, y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.organ) {
      const ow = this.organ.width / this.dpr;
      const breathe = 1 + Math.sin(t * 0.9) * 0.012;
      const cx = w * 0.52 + this.pointer.x * 22;
      const cy = h * 0.5 + this.pointer.y * 16 - this.scroll * h * 0.25 + Math.sin(t * 0.6) * 6;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(t * 0.25) * 0.03 + this.pointer.x * 0.04);
      ctx.scale(breathe * (1 + this.scroll * 0.25), breathe * (1 + this.scroll * 0.25));
      ctx.globalAlpha = 1 - this.scroll * 0.4;
      ctx.drawImage(this.organ, -ow / 2, -ow / 2, ow, ow);
      ctx.restore();
    }
    for (const f of this.fibers) if (f.depth >= 0.8) this.drawFiber(f, t, true);
  }
}

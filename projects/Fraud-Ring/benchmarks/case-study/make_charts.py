#!/usr/bin/env python3
"""Render the benchmark-package charts as standalone SVG (standard library only).

Reads results/summary.csv, results/incremental_steps.csv and results/run_manifest.json
and writes charts/*.svg. Colours are the workstation's light-theme algorithm series
(frontend/src/styles/_tokens.scss), so figures match the app.

Usage: python benchmarks/case-study/make_charts.py
"""
from __future__ import annotations

import csv
import json
import math
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
RES = HERE / "results"
OUT = HERE / "charts"

COL = {"DFS": "#257de0", "BFS": "#f47230", "DSU": "#00b894", "BASELINE": "#6a4ce2", "REBUILD": "#f47230"}
INK, INK2, GRID, BG = "#17181a", "#5b5e66", "#e6e6e3", "#ffffff"
FONT = "font-family='Inter, Segoe UI, Helvetica, Arial, sans-serif'"
W, H = 880, 500
L, R, T, B = 78, 150, 64, 64


def esc(s: str) -> str:
    return str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def svg_open(title: str, subtitle: str) -> list[str]:
    return [f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {W} {H}' width='{W}' height='{H}' {FONT}>",
            f"<title>{esc(title)}</title>",
            f"<rect width='{W}' height='{H}' fill='{BG}'/>",
            f"<text x='{L}' y='28' font-size='17' font-weight='600' fill='{INK}'>{esc(title)}</text>",
            f"<text x='{L}' y='48' font-size='12.5' fill='{INK2}'>{esc(subtitle)}</text>"]


def nice_ticks(lo: float, hi: float, n: int = 5) -> list[float]:
    span = hi - lo or 1
    step = 10 ** math.floor(math.log10(span / n))
    for m in (1, 2, 2.5, 5, 10):
        if span / (step * m) <= n:
            step *= m
            break
    t = math.floor(lo / step) * step
    out = []
    while t <= hi + 1e-9:
        out.append(round(t, 10))
        t += step
    return out


def fmt(v: float) -> str:
    if v >= 1000:
        return f"{v/1000:g}k" if v < 1e6 else f"{v/1e6:g}M"
    return f"{v:g}"


def line_chart(name, title, subtitle, series, xlabel, ylabel, logx=False, logy=False, labels_at_end=True):
    xs = [x for pts in series.values() for x, _ in pts]
    ys = [y for pts in series.values() for _, y in pts if y > 0]
    fx = (lambda v: math.log10(v)) if logx else (lambda v: v)
    fy = (lambda v: math.log10(v)) if logy else (lambda v: v)
    x0, x1 = fx(min(xs)), fx(max(xs))
    if logy:
        y0, y1 = math.floor(math.log10(min(ys))), math.ceil(math.log10(max(ys)))
    else:
        y0, y1 = 0, max(ys) * 1.08
    pw, ph = W - L - R, H - T - B
    sx = lambda v: L + (fx(v) - x0) / ((x1 - x0) or 1) * pw
    sy = lambda v: T + ph - (fy(v) - y0) / ((y1 - y0) or 1) * ph
    s = svg_open(title, subtitle)
    yt = [10 ** e for e in range(int(y0), int(y1) + 1)] if logy else nice_ticks(0, y1)
    for t in yt:
        y = sy(t)
        s.append(f"<line x1='{L}' x2='{L+pw}' y1='{y:.1f}' y2='{y:.1f}' stroke='{GRID}' stroke-width='1'/>")
        s.append(f"<text x='{L-10}' y='{y+4:.1f}' font-size='11.5' fill='{INK2}' text-anchor='end'>{fmt(t)}</text>")
    xt = sorted(set(xs)) if logx else nice_ticks(min(xs), max(xs), 6)
    for t in xt:
        x = sx(t)
        s.append(f"<text x='{x:.1f}' y='{T+ph+20}' font-size='11.5' fill='{INK2}' text-anchor='middle'>{fmt(t)}</text>")
    s.append(f"<line x1='{L}' x2='{L+pw}' y1='{T+ph}' y2='{T+ph}' stroke='{INK2}' stroke-width='1'/>")
    s.append(f"<text x='{L+pw/2:.1f}' y='{H-16}' font-size='12' fill='{INK2}' text-anchor='middle'>{esc(xlabel)}</text>")
    s.append(f"<text transform='translate(20 {T+ph/2:.1f}) rotate(-90)' font-size='12' fill='{INK2}' text-anchor='middle'>{esc(ylabel)}</text>")
    ends = []
    for key, pts in series.items():
        pts = [(x, y) for x, y in sorted(pts) if y > 0 or not logy]
        c = COL.get(key.split()[0], INK)
        d = " ".join(f"{'M' if i == 0 else 'L'}{sx(x):.1f},{sy(y):.1f}" for i, (x, y) in enumerate(pts))
        s.append(f"<path d='{d}' fill='none' stroke='{c}' stroke-width='2' stroke-linejoin='round'/>")
        if len(pts) <= 12:
            for x, y in pts:
                s.append(f"<circle cx='{sx(x):.1f}' cy='{sy(y):.1f}' r='4.5' fill='{c}' stroke='{BG}' stroke-width='2'/>")
        ends.append([sy(pts[-1][1]), sx(pts[-1][0]), key, c])
    if labels_at_end:
        ends.sort()
        for i in range(1, len(ends)):
            if ends[i][0] - ends[i - 1][0] < 16:
                ends[i][0] = ends[i - 1][0] + 16
        for y, x, key, c in ends:
            s.append(f"<text x='{x+10:.1f}' y='{y+4:.1f}' font-size='12.5' font-weight='600' fill='{INK}'>"
                     f"<tspan fill='{c}'>●</tspan> {esc(key)}</text>")
    s.append("</svg>")
    (OUT / f"{name}.svg").write_text("\n".join(s), encoding="utf-8")


def bar_chart(name, title, subtitle, groups, keys, ylabel, logy=False, legend=True):
    vals = [v for g in groups.values() for v in g.values() if v > 0]
    y0, y1 = (math.floor(math.log10(min(vals))), math.ceil(math.log10(max(vals)))) if logy else (0, max(vals) * 1.12)
    pw, ph = W - L - 40, H - T - B - 18
    fy = (lambda v: math.log10(v)) if logy else (lambda v: v)
    sy = lambda v: T + 26 + ph - (fy(v) - y0) / ((y1 - y0) or 1) * ph
    s = svg_open(title, subtitle)
    lx = L
    for k in (keys if legend else []):
        s.append(f"<rect x='{lx}' y='{T-6}' width='10' height='10' rx='2' fill='{COL[k]}'/>"
                 f"<text x='{lx+15}' y='{T+3}' font-size='12' fill='{INK}'>{k}</text>")
        lx += 70
    yt = [10 ** e for e in range(int(y0), int(y1) + 1)] if logy else nice_ticks(0, y1)
    for t in yt:
        y = sy(t)
        s.append(f"<line x1='{L}' x2='{L+pw}' y1='{y:.1f}' y2='{y:.1f}' stroke='{GRID}'/>")
        s.append(f"<text x='{L-10}' y='{y+4:.1f}' font-size='11.5' fill='{INK2}' text-anchor='end'>{fmt(t)}</text>")
    gw = pw / len(groups)
    bw = min(26, (gw - 24) / len(keys) - 2)
    base = sy(10 ** y0) if logy else sy(0)
    for gi, (g, vs) in enumerate(groups.items()):
        gx = L + gi * gw + (gw - len(keys) * (bw + 2)) / 2
        for ki, k in enumerate(keys):
            v = vs.get(k)
            if not v:
                continue
            x, y = gx + ki * (bw + 2), sy(v)
            h = max(base - y, 1)
            s.append(f"<path d='M{x:.1f},{base:.1f} V{y+3:.1f} q0,-3 3,-3 h{bw-6:.1f} q3,0 3,3 V{base:.1f} Z' fill='{COL[k]}'>"
                     f"<title>{esc(g)} {k}: {v:.3f} ms</title></path>")
        s.append(f"<text x='{L+gi*gw+gw/2:.1f}' y='{base+18:.1f}' font-size='11.5' fill='{INK}' text-anchor='middle'>{esc(g)}</text>")
    s.append(f"<line x1='{L}' x2='{L+pw}' y1='{base:.1f}' y2='{base:.1f}' stroke='{INK2}'/>")
    s.append(f"<text transform='translate(20 {T+26+ph/2:.1f}) rotate(-90)' font-size='12' fill='{INK2}' text-anchor='middle'>{esc(ylabel)}</text>")
    s.append("</svg>")
    (OUT / f"{name}.svg").write_text("\n".join(s), encoding="utf-8")


def main() -> None:
    OUT.mkdir(exist_ok=True)
    rows = list(csv.DictReader(open(RES / "summary.csv")))
    man = json.loads((RES / "run_manifest.json").read_text())
    env = man.get("environment") or {}
    env_line = f"Median of {man['measuredRepetitions']} measured runs after {man['warmupIterations']} warm-ups · " \
               f"{env.get('javaVersion') or env.get('java.version') or 'JVM'} · {env.get('availableProcessors', '?')} cores"

    # 1 Scaling (log-log)
    ser = defaultdict(list)
    for r in rows:
        if r["series"] == "scaling":
            ser[r["algorithm"]].append((int(r["vertices"]), float(r["median_ms"])))
    line_chart("01-scaling", "DFS, BFS and DSU grow near-linearly with |V|; the baseline is 30–90× slower even when small",
               "MIXED_REALISTIC graphs, |E| ≈ 2|V| · " + env_line, dict(ser), "Vertices |V| (log scale)",
               "Median time, ms (log scale)", logx=True, logy=True)

    # 2 Stress topologies
    groups = defaultdict(dict)
    short = {"stress-long-chain": "Long chain", "stress-star": "Star", "stress-single-large": "One large comp.",
             "stress-many-clusters": "Many clusters", "stress-sparse-random": "Sparse random",
             "stress-isolated": "All isolated", "stress-dense": "Dense (25%)"}
    for r in rows:
        if r["series"] == "stress":
            groups[short.get(r["dataset"], r["dataset"])][r["algorithm"]] = float(r["median_ms"])
    stress_v = next((r["vertices"] for r in rows if r["series"] == "stress"), "?")
    bar_chart("02-stress", "DSU wins on clustered and isolated inputs, ties on trees, and loses on dense graphs",
              f"|V| = {int(stress_v):,} (dense: |V| = {int(stress_v)//10:,}, 25% of all pairs) · median ms, log scale",
              dict(groups), ["DFS", "BFS", "DSU"], "Median time, ms (log scale)", logy=True)

    # 3 Baseline: the input that stresses it (one large component) vs the one that favours it (isolated)
    bl = defaultdict(dict)
    for r in rows:
        if r["series"] == "baseline-stress":
            bl[f"{int(r['vertices']):,} · one component"][r["algorithm"]] = float(r["median_ms"])
    for r in rows:
        if r["series"] == "baseline-favouring":
            bl[f"{int(r['vertices']):,} · all isolated"][r["algorithm"]] = float(r["median_ms"])
    bar_chart("03-baseline", "The baseline is quadratic on one large component and closest to the others when nothing connects",
              "Repeated reachability O(V(V+E)) vs linear methods · median ms, log scale", dict(bl),
              ["DFS", "BFS", "DSU", "BASELINE"], "Median time, ms (log scale)", logy=True)

    # 4 Incremental cumulative cost
    steps = defaultdict(list)
    for r in csv.DictReader(open(RES / "incremental_steps.csv")):
        steps[r["dataset"]].append(r)
    target = next((k for k in steps if k.startswith("scale-5000")), next(iter(steps), None))
    if target:
        cd = cr = 0.0
        dsu, reb = [], []
        for r in steps[target]:
            cd += int(r["dsu_step_ns"]) / 1e6
            cr += int(r["dfs_rebuild_ns"]) / 1e6
            dsu.append((int(r["step"]), cd))
            reb.append((int(r["step"]), cr))
        line_chart("04-incremental", "Updating as links arrive: DSU stays near zero while rebuilding grows linearly",
                   f"{target}: cumulative time over {len(dsu)} arriving links · DSU union vs full DFS rebuild per link",
                   {"DSU update": dsu, "REBUILD (DFS)": reb}, "Arriving links", "Cumulative time, ms")

    # 5 Component size distribution of the largest scaling dataset
    dists = man.get("componentSizeDistributions", {})
    if dists:
        big = max(dists, key=lambda k: int(k.split("-")[1]))
        d = {int(k): v for k, v in dists[big].items()}
        lab = {f"size {k:,}": {"DSU": d[k]} for k in sorted(d)}
        bar_chart("05-component-sizes", "Three size classes: isolated accounts, small clusters and two giant components",
                  f"{big}: number of components of each size (log scale)", lab, ["DSU"],
                  "Components (log scale)", logy=True, legend=False)
    print("charts written to", OUT)


if __name__ == "__main__":
    main()

"""Build the Word version of the CHOPPER report.

Step 1 (this script): convert report/CHOPPER_Report.md into Word-friendly HTML (report/build/report.html):
  * chapters become Heading 1 with a page break, sub-sections Heading 2/3 (so Word's TOC picks them up);
  * images are embedded later by Word, Mermaid is replaced by docs/architecture.png;
  * LaTeX math is rewritten as readable Unicode text.
Step 2: report/build_docx.ps1 drives Microsoft Word to turn the HTML into CHOPPER_Report.docx (+ PDF),
inserting a table of contents, page numbers and embedding every picture.

Usage:  python report/build_docx.py
"""
from __future__ import annotations

import html
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MD = ROOT / "report" / "CHOPPER_Report.md"
OUT = ROOT / "report" / "build" / "chopper_report.html"

# ----------------------------------------------------------------------------------- LaTeX -> text
GREEK = {"alpha": "α", "beta": "β", "gamma": "γ", "delta": "δ", "sigma": "σ", "mu": "μ", "theta": "θ", "lambda": "λ",
         "epsilon": "ε", "phi": "φ", "pi": "π", "rho": "ρ", "eta": "η", "omega": "ω", "tau": "τ", "chi": "χ",
         "Sigma": "Σ", "Delta": "Δ"}
SYMBOLS = {"times": "×", "cdot": "·", "approx": "≈", "ge": "≥", "geq": "≥", "le": "≤", "leq": "≤", "in": "∈", "neq": "≠",
           "sum": "Σ", "infty": "∞", "pm": "±", "to": "→", "rightarrow": "→", "lvert": "|", "rvert": "|", "lVert": "‖",
           "rVert": "‖", "mid": "|", "ell": "ℓ", "quad": "  ", "qquad": "    ", "log": "log", "exp": "exp", "ln": "ln",
           "min": "min", "max": "max", ",": " ", ";": " ", "!": "", "left": "", "right": ""}
SUP = str.maketrans("0123456789+-=()niTk", "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱᵀᵏ")
SUB = str.maketrans("0123456789+-=()aeoxijklmnprstuvLRGB", "₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₒₓᵢⱼₖₗₘₙₚᵣₛₜᵤᵥLRGB")
UNHANDLED: set[str] = set()


def _group(s: str, i: int) -> tuple[str, int]:
    """Return the {...} group (or single char) starting at s[i] and the index after it."""
    while i < len(s) and s[i] == " ":
        i += 1
    if i < len(s) and s[i] == "{":
        depth, j = 0, i
        while j < len(s):
            depth += s[j] == "{"
            depth -= s[j] == "}"
            if depth == 0:
                return s[i + 1:j], j + 1
            j += 1
        return s[i + 1:], len(s)
    if i < len(s) and s[i] == "\\":
        m = re.match(r"\\[A-Za-z]+", s[i:])
        if m:
            return m.group(0), i + len(m.group(0))
    return (s[i], i + 1) if i < len(s) else ("", i)


def latex(s: str) -> str:
    out, i = [], 0
    while i < len(s):
        c = s[i]
        if c == "\\":
            m = re.match(r"\\([A-Za-z]+|[,;!])", s[i:])
            if not m:
                out.append(s[i + 1:i + 2]); i += 2; continue
            cmd = m.group(1); i += len(m.group(0))
            if cmd == "frac":
                a, i = _group(s, i); b, i = _group(s, i)
                A, B = latex(a), latex(b)
                wrap = lambda t: t if re.fullmatch(r"[\w.|·-]+", t) else f"({t})"
                frac = f"{wrap(A)}/{wrap(B)}"
                if "".join(out).rstrip().endswith("log"):
                    frac = f"[{frac}]"
                out.append(frac + " ")
            elif cmd == "sqrt":
                a, i = _group(s, i); out.append(f"√({latex(a)})")
            elif cmd in ("hat", "bar"):
                a, i = _group(s, i); out.append(latex(a) + ("̂" if cmd == "hat" else "̄"))
            elif cmd in ("text", "mathrm", "mathbf", "operatorname", "textbf", "mathit"):
                a, i = _group(s, i); out.append(latex(a))
            elif cmd == "mathbb":
                a, i = _group(s, i); out.append({"R": "ℝ", "1": "𝟙", "E": "𝔼", "N": "ℕ"}.get(a, a))
            elif cmd in GREEK:
                out.append(GREEK[cmd])
            elif cmd in SYMBOLS:
                out.append(SYMBOLS[cmd])
            else:
                UNHANDLED.add(cmd); out.append(cmd)
        elif c in "^_":
            a, i = _group(s, i + 1)
            t = latex(a)
            table = SUP if c == "^" else SUB
            conv = t.translate(table)
            simple = all(ch.translate(table) != ch or ch in " " for ch in t)
            if simple and len(t) <= 4:
                out.append(conv)
            elif c == "^":
                out.append("" + t + "")
            else:
                out.append("" + t + "")
        elif c in "{}":
            i += 1
        else:
            out.append(c); i += 1
    res = re.sub(r"\s{2,}", " ", "".join(out)).strip()
    res = re.sub(r"(?<=[\s(=])-(?=[\d(\w])", "−", res).replace(" - ", " − ")
    res = re.sub(r"(?<=[0-9a-zμσβ)ᵢ-ᵪ₀-ₜ])-(?=[0-9a-zA-Zμσ(])", "−", res)
    return res


def math_html(s: str) -> str:
    """Escape LaTeX-derived text and turn sub/sup markers into tags."""
    return (html.escape(s).replace("", "<sup>").replace("", "</sup>")
            .replace("", "<sub>").replace("", "</sub>"))


# ----------------------------------------------------------------------------------- inline markdown
def inline(t: str) -> str:
    maths: list[str] = []

    def stash_math(m: re.Match) -> str:
        maths.append(f'<span class="math">{math_html(latex(m.group(1)))}</span>')
        return f"\x00{len(maths) - 1}\x00"

    t = re.sub(r"\$(?!\s)([^$\n]+?)\$", stash_math, t)
    codes: list[str] = []

    def stash_code(m: re.Match) -> str:
        codes.append(f'<code>{html.escape(m.group(1))}</code>')
        return f"\x01{len(codes) - 1}\x01"

    t = re.sub(r"`([^`]+)`", stash_code, t)
    t = html.escape(t, quote=False)
    t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)
    t = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<i>\1</i>", t)
    t = re.sub(r"\[([^\]]+)\]\((https?://[^)]+)\)", r'<a href="\2">\1</a>', t)
    t = re.sub(r"(\w)\^\{([^}]+)\}", r"\1<sup>\2</sup>", t)  # e^{-z} written outside $...$ (table headers)
    t = re.sub(r"\x00(\d+)\x00", lambda m: maths[int(m.group(1))], t)
    t = re.sub(r"\x01(\d+)\x01", lambda m: codes[int(m.group(1))], t)
    return t


# ----------------------------------------------------------------------------------- blocks
IMG_DIR = OUT.parent / "img"


def print_copy(path: Path, max_px: int) -> Path:
    """Downscaled copy for Word (300-dpi originals make Word's save extremely slow).

    1500 px across a ~6.5 in column is still ~230 dpi, so print quality is unaffected.
    """
    from PIL import Image

    IMG_DIR.mkdir(parents=True, exist_ok=True)
    rel = path.relative_to(ROOT).as_posix().replace("/", "__")
    out = IMG_DIR / (Path(rel).stem + ".png")
    if out.exists() and out.stat().st_mtime >= path.stat().st_mtime:
        return out
    with Image.open(path) as im:
        im = im.convert("RGB")
        if im.width > max_px:
            im = im.resize((max_px, round(im.height * max_px / im.width)), Image.LANCZOS)
        im.save(out, optimize=True)
    return out


def image_tag(alt: str, rel: str, fig_no: int) -> str:
    path = (MD.parent / rel).resolve()
    if not path.exists():
        raise FileNotFoundError(path)
    narrow = "mobile" in path.name
    width = 250 if narrow else (520 if "architecture" not in path.name else 550)
    caption = re.sub(r"^Graph (\d+)$", r"Mandatory Graph \1", alt)
    src = print_copy(path, 900 if narrow else 1500)
    return (f'<p class="fig"><img src="{src.as_uri()}" width="{width}" alt="{html.escape(alt)}"></p>'
            f'<p class="caption">Figure {fig_no}: {html.escape(caption)}</p>')


def table_html(rows: list[str]) -> str:
    cells = [[c.replace("\\|", "|").strip() for c in re.split(r"(?<!\\)\|", r.strip().strip("|"))] for r in rows]
    head, body = cells[0], cells[2:]
    cls = "data wide" if len(head) >= 8 else "data"
    out = [f'<table class="{cls}"><thead><tr>' + "".join(f"<th>{inline(c)}</th>" for c in head) + "</tr></thead><tbody>"]
    for r in body:
        out.append("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>")
    out.append("</tbody></table>")
    return "".join(out)


def list_html(items: list[tuple[int, bool, str]]) -> str:
    """items: (indent, ordered, text) -> nested lists."""
    out, stack = [], []  # stack of (indent, tag)
    for ind, ordered, text in items:
        tag = "ol" if ordered else "ul"
        while stack and ind < stack[-1][0]:
            out.append(f"</li></{stack.pop()[1]}>")
        if not stack or ind > stack[-1][0]:
            out.append(f"<{tag}><li>")
            stack.append((ind, tag))
        else:
            out.append("</li><li>")
        out.append(inline(text))
    while stack:
        out.append(f"</li></{stack.pop()[1]}>")
    return "".join(out)


def convert(md: str) -> str:
    # drop the Markdown title block and its manual table of contents (Word builds both itself)
    md = md[md.index("## Chapter 1"):]
    lines = md.splitlines()
    out: list[str] = []
    fig = 0
    i = 0
    while i < len(lines):
        ln = lines[i]
        s = ln.strip()
        if not s or s == "---":
            i += 1; continue
        if s.startswith("```"):
            lang = s[3:].strip()
            j = i + 1
            block = []
            while j < len(lines) and not lines[j].strip().startswith("```"):
                block.append(lines[j]); j += 1
            if lang == "mermaid":
                fig += 1
                out.append(image_tag("CHOPPER system architecture", "../docs/architecture.png", fig))
            elif not (lang == "" and any("Offline (training)" in b for b in block)):
                out.append("<pre>" + html.escape("\n".join(block)) + "</pre>")
            i = j + 1; continue
        if s.startswith("$$"):
            j = i
            buf = s[2:]
            while not buf.rstrip().endswith("$$") or (j == i and buf.strip() == ""):
                j += 1; buf += " " + lines[j].strip()
            out.append(f'<p class="equation">{math_html(latex(buf.rstrip()[:-2]))}</p>')
            i = j + 1; continue
        m = re.match(r"^(#{2,4})\s+(.*)$", s)
        if m:
            level = len(m.group(1)) - 1  # ## -> h1, ### -> h2, #### -> h3
            title = m.group(2)
            title = re.sub(r"^Chapter (\d+) — ", r"Chapter \1: ", title)
            cls = ' class="chapter"' if level == 1 else ""
            out.append(f"<h{level}{cls}>{inline(title)}</h{level}>")
            i += 1; continue
        if s.startswith("!["):
            mm = re.match(r"!\[([^\]]*)\]\(([^)]+)\)", s)
            fig += 1
            out.append(image_tag(mm.group(1), mm.group(2), fig))
            i += 1; continue
        if s.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                rows.append(lines[i]); i += 1
            out.append(table_html(rows)); continue
        if s.startswith(">"):
            buf = []
            while i < len(lines) and lines[i].strip().startswith(">"):
                buf.append(lines[i].strip()[1:].strip()); i += 1
            out.append(f'<p class="notice">{inline(" ".join(buf))}</p>'); continue
        if re.match(r"^(\s*)([-*]|\d+\.)\s+", ln):
            items = []
            while i < len(lines):
                mm = re.match(r"^(\s*)([-*]|\d+\.)\s+(.*)$", lines[i])
                if mm:
                    items.append((len(mm.group(1)), mm.group(2)[0].isdigit(), mm.group(3))); i += 1
                elif lines[i].strip() and lines[i].startswith("  ") and items:
                    ind, o, t = items[-1]; items[-1] = (ind, o, t + " " + lines[i].strip()); i += 1
                else:
                    break
            out.append(list_html(items)); continue
        buf = [s]
        i += 1
        while i < len(lines) and lines[i].strip() and not re.match(r"^(#|\||!\[|```|>|\$\$|\s*([-*]|\d+\.)\s)", lines[i].strip()) and lines[i].strip() != "---":
            buf.append(lines[i].strip()); i += 1
        out.append(f"<p>{inline(' '.join(buf))}</p>")
    return "\n".join(out)


CSS = """
@page { size: 21cm 29.7cm; margin: 2.2cm 2.2cm 2.2cm 2.2cm; }
body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11pt; color: #1d1f23; line-height: 1.35; }
h1 { font-family: 'Segoe UI Semibold', 'Segoe UI', Arial, sans-serif; font-size: 22pt; color: #1d1f23; font-weight: normal;
     margin: 0 0 10pt 0; padding-bottom: 6pt; border-bottom: 2pt solid #2f5fd0; page-break-before: always; }
h2 { font-family: 'Segoe UI Semibold', 'Segoe UI', Arial, sans-serif; font-size: 14.5pt; color: #2f5fd0; font-weight: normal; margin: 16pt 0 6pt 0; page-break-after: avoid; }
h3 { font-family: 'Segoe UI Semibold', 'Segoe UI', Arial, sans-serif; font-size: 12pt; color: #1d1f23; font-weight: normal; margin: 12pt 0 4pt 0; page-break-after: avoid; }
p { margin: 0 0 7pt 0; text-align: justify; }
li { margin: 0 0 3pt 0; text-align: left; }
ul, ol { margin-top: 0; margin-bottom: 7pt; }
table.data { border-collapse: collapse; width: 100%; margin: 4pt 0 10pt 0; font-size: 9pt; page-break-inside: auto; }
table.data.wide { font-size: 7.8pt; }
table.data th { background: #e8eefb; color: #1d1f23; font-weight: bold; border: 0.75pt solid #c5d3ef; padding: 3pt 4pt; text-align: left; }
table.data td { border: 0.75pt solid #d9dee6; padding: 3pt 4pt; vertical-align: top; text-align: left; }
p.fig { text-align: center; margin: 8pt 0 2pt 0; page-break-after: avoid; }
p.caption { text-align: center; font-size: 9pt; color: #5d6470; font-style: italic; margin: 0 0 12pt 0; }
p.equation { text-align: center; font-family: 'Cambria Math', Cambria, serif; font-size: 12pt; margin: 6pt 0 8pt 0; }
span.math { font-family: 'Cambria Math', Cambria, serif; }
p.notice { background: #fbf6e6; border: 0.75pt solid #e6cf86; color: #5a4a12; padding: 6pt 8pt; font-size: 10pt; }
pre { font-family: Consolas, 'Courier New', monospace; font-size: 8.5pt; background: #f3f5f7; border: 0.75pt solid #d9dee6; padding: 6pt; }
code { font-family: Consolas, 'Courier New', monospace; font-size: 9.5pt; color: #2b3a67; }
.cover-title { font-family: 'Segoe UI Light', 'Segoe UI', Arial, sans-serif; font-size: 40pt; color: #1d1f23; margin: 0; text-align: left; }
.cover-sub { font-size: 16pt; color: #2f5fd0; margin: 4pt 0 22pt 0; text-align: left; }
.cover-meta td { font-size: 11pt; padding: 3pt 14pt 3pt 0; vertical-align: top; }
.cover-meta td.k { color: #6d7380; }
.glance-title { font-family: 'Segoe UI Semibold', 'Segoe UI', Arial, sans-serif; font-size: 14pt; color: #1e7a40; margin: 14pt 0 4pt 0; }
.glance { background: #edf7f0; border: 0.75pt solid #94cfa8; padding: 6pt 8pt; font-size: 10pt; }
tr.best td { background: #edf7f0; font-weight: bold; }
"""


def cover() -> str:
    icon = (ROOT / "frontend" / "public" / "icons" / "icon-192x192.png").as_uri()
    hero = print_copy(ROOT / "docs" / "screenshots" / "03_dashboard.png", 1500).as_uri()
    meta = [
        ("Project", "CHOPPER — Explainable Diabetes Risk Intelligence Platform"),
        ("Course context", "Second Year · Semester 3 · Sprint 2 — Class Project"),
        ("Category", "Machine Learning · Explainable AI · Full-Stack Software Engineering"),
        ("Primary dataset", "Pima Indians Diabetes Database (768 patients, 8 features)"),
        ("Models", "Logistic Regression, KNN, Decision Tree, Random Forest (selected), XGBoost, SVM"),
        ("Stack", "Python · FastAPI · scikit-learn · SHAP/LIME · Spring Boot · PostgreSQL · Angular · Docker"),
        ("Date", date.today().strftime("%d %B %Y")),
    ]
    rows = "".join(f'<tr><td class="k">{k}</td><td>{html.escape(v)}</td></tr>' for k, v in meta)
    glance = at_a_glance()
    return glance_wrap(rows, icon, hero, glance)


def at_a_glance() -> str:
    """'Best model' summary built from the executed results (never hard-coded)."""
    import json
    res = ROOT / "ml-service" / "results"
    sel = json.loads((res / "model_selection.json").read_text(encoding="utf-8"))
    cmp_ = json.loads((res / "comparison.json").read_text(encoding="utf-8"))
    best, name = sel["selected_model"], sel["selected_display_name"]
    t = sel["selected_test_metrics"]
    ranking = sorted(sel["composite"].items(), key=lambda kv: -kv[1])
    disp = {r["model"]: r for r in cmp_["test_table"]}
    names = {"logistic_regression": "Logistic Regression", "knn": "K-Nearest Neighbors", "decision_tree": "Decision Tree",
             "random_forest": "Random Forest", "xgboost": "XGBoost", "svm": "Support Vector Machine"}
    wins = sum(1 for v in sel["sensitivity_analysis"].values() if v["winner"] == name)
    parts = []
    for i, (k, v) in enumerate(ranking):
        r = disp[names[k]]
        cls = ' class="best"' if k == best else ""
        star = " ★" if k == best else ""
        parts.append(f"<tr{cls}><td>{i + 1}</td><td>{names[k]}{star}</td><td>{v:.4f}</td><td>{r['ROC-AUC']:.3f}</td>"
                     f"<td>{r['recall']:.3f}</td><td>{r['specificity']:.3f}</td><td>{r['Brier']:.3f}</td></tr>")
    rows = "".join(parts)
    return f"""
<p class="glance-title">At a glance — best model: <b>{name}</b></p>
<p class="glance">Six classifiers were tuned independently on 614 training patients and evaluated once on 154 untouched test
patients. <b>{name}</b> ranks first on the validation-only selection score (CV ROC-AUC, out-of-fold recall, F1, precision,
PR-AUC and calibration) and stays first under {wins} of {len(sel['sensitivity_analysis'])} alternative weightings. On the test set,
at its training-selected threshold of {t['threshold']:.2f}, it detects <b>{t['tp']} of {t['tp'] + t['fn']}</b> diabetic patients
(recall {t['recall']:.1%}, specificity {t['specificity']:.1%}, ROC-AUC {t['roc_auc']:.3f}, Brier {t['brier']:.3f}).
All six models are close (overlapping 95% confidence intervals), so the evaluation protocol matters more than the algorithm.</p>
<table class="data"><thead><tr><th>Rank</th><th>Model</th><th>Selection score</th><th>Test ROC-AUC</th><th>Test recall</th>
<th>Test specificity</th><th>Test Brier</th></tr></thead><tbody>{rows}</tbody></table>
"""


def glance_wrap(rows: str, icon: str, hero: str, glance: str) -> str:
    return f"""
<p><img src="{icon}" width="72"></p>
<p class="cover-title">CHOPPER</p>
<p class="cover-sub">Explainable Diabetes Risk Intelligence Platform — Project Report</p>
<table class="cover-meta">{rows}</table>
{glance}
<p class="fig"><img src="{hero}" width="560"></p>
<p class="notice"><b>Notice:</b> This predictive engine is designed strictly for educational and academic evaluation purposes.
It does not provide medical advice, clinical diagnoses, or treatment recommendations. Predictions must not be utilized as
professional medical guidance.</p>
<p class="tocmarker">[[TOC]]</p>
"""


def write_mht(doc: str) -> Path:
    """Single-file web archive (MHTML) with every picture embedded.

    Word imports MHTML pictures natively; opening the plain HTML and breaking picture links instead makes
    Word's save hang. Each image part's Content-Location equals the <img src> URI.
    """
    import base64
    import quopri

    boundary = "----=_CHOPPER_REPORT_PART"
    page_uri = OUT.with_suffix(".htm").as_uri()
    parts = [
        "MIME-Version: 1.0",
        f'Content-Type: multipart/related; boundary="{boundary}"; type="text/html"',
        "",
        f"--{boundary}",
        'Content-Type: text/html; charset="utf-8"',
        "Content-Transfer-Encoding: quoted-printable",
        f"Content-Location: {page_uri}",
        "",
        quopri.encodestring(doc.encode("utf-8")).decode("ascii"),
    ]
    for uri in dict.fromkeys(re.findall(r'<img src="(file:///[^"]+)"', doc)):
        path = Path(uri.replace("file:///", "").replace("%20", " "))
        data = base64.encodebytes(path.read_bytes()).decode("ascii")
        parts += [f"--{boundary}", "Content-Type: image/png", "Content-Transfer-Encoding: base64",
                  f"Content-Location: {uri}", "", data]
    parts.append(f"--{boundary}--")
    mht = OUT.with_suffix(".mht")
    mht.write_text("\r\n".join(parts), encoding="ascii", newline="")
    print(f"wrote {mht} ({mht.stat().st_size / 1e6:.1f} MB)")
    return mht


def main() -> None:
    body = convert(MD.read_text(encoding="utf-8"))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    doc = f"""<!doctype html><html><head><meta charset="utf-8"><title>CHOPPER — Project Report</title>
<style>{CSS}</style></head><body>{cover()}{body}</body></html>"""
    OUT.write_text(doc, encoding="utf-8")
    write_mht(doc)
    n_tables = doc.count('<table class="data"')
    print(f"wrote {OUT} ({len(doc):,} chars, {doc.count('<img')} images, {n_tables} tables)")
    if UNHANDLED:
        print("UNHANDLED LaTeX commands:", sorted(UNHANDLED))
    left = re.findall(r"\\[A-Za-z]+", re.sub(r"<pre>.*?</pre>", "", body, flags=re.S))
    if left:
        print("leftover backslashes:", sorted(set(left))[:20])


if __name__ == "__main__":
    main()

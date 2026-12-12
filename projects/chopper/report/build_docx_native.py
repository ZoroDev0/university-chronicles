"""Native .docx writer for the CHOPPER report (standard library + Pillow only).

Why: Word's HTML import embeds pictures extremely slowly (saving 54 images hangs), and the npm/pip docx
libraries cannot be installed on this machine's network. This module writes WordprocessingML directly:
headings (Heading 1-3 with outline levels for the TOC), styled paragraphs and inline runs (bold, italic,
code, math, sub/superscript, links), bullet/numbered lists, bordered tables with repeating header rows,
natively embedded PNG pictures, a TOC field, a running header and page numbers.

Usage:  ml-service/.venv/Scripts/python report/build_docx_native.py
Then (optional, refreshes the TOC page numbers and exports PDF):  powershell -File report/finish_docx.ps1
"""
from __future__ import annotations

import html
import re
import sys
import zipfile
from datetime import date, datetime, timezone
from pathlib import Path
from xml.sax.saxutils import escape

sys.path.insert(0, str(Path(__file__).parent))
import build_docx as B  # noqa: E402  (latex(), inline(), print_copy(), at-a-glance data)

from PIL import Image  # noqa: E402

ROOT = B.ROOT
OUT = ROOT / "report" / "CHOPPER_Report.docx"
EMU_PER_IN = 914400
TEXT_WIDTH_IN = 6.4                    # A4 with 2.2 cm margins = 6.54 in

# ======================================================================================= XML helpers
def x(s: str) -> str:
    return escape(s, {'"': "&quot;"})


class Doc:
    def __init__(self) -> None:
        self.body: list[str] = []
        self.media: list[tuple[str, bytes]] = []
        self.rels: list[tuple[str, str, str]] = []   # (rId, type, target)
        self._pic = 0
        self.links: dict[str, str] = {}

    # ---------------------------------------------------------------- relationships / media
    def rel(self, typ: str, target: str, external: bool = False) -> str:
        rid = f"rId{len(self.rels) + 10}"
        self.rels.append((rid, typ, target + ("|ext" if external else "")))
        return rid

    def image(self, path: Path, width_in: float, max_px: int = 1500, center: bool = True) -> str:
        src = B.print_copy(path, max_px)
        data = src.read_bytes()
        with Image.open(src) as im:
            w, h = im.size
        self._pic += 1
        name = f"image{self._pic}.png"
        self.media.append((name, data))
        rid = self.rel("http://schemas.openxmlformats.org/officeDocument/2006/relationships/image", f"media/{name}")
        cx = int(width_in * EMU_PER_IN)
        cy = int(cx * h / w)
        max_cy = int(8.6 * EMU_PER_IN)            # never taller than the printable area
        if cy > max_cy:
            cx, cy = int(cx * max_cy / cy), max_cy
        n = self._pic
        drawing = (
            f'<w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="{cx}" cy="{cy}"/>'
            f'<wp:docPr id="{n}" name="Picture {n}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>'
            f'<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>'
            f'<pic:nvPicPr><pic:cNvPr id="{n}" name="{name}"/><pic:cNvPicPr/></pic:nvPicPr>'
            f'<pic:blipFill><a:blip r:embed="{rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
            f'<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>'
            f'</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing>')
        jc = '<w:jc w:val="center"/>' if center else ""
        return f'<w:p><w:pPr><w:pStyle w:val="Figure"/>{jc}<w:keepNext/></w:pPr><w:r>{drawing}</w:r></w:p>'

    def hyperlink_rid(self, url: str) -> str:
        if url not in self.links:
            self.links[url] = self.rel("http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink", url, external=True)
        return self.links[url]

    # ---------------------------------------------------------------- inline runs
    def runs(self, markup: str, base: str = "") -> str:
        """Convert the mini-HTML produced by build_docx.inline() into Word runs."""
        out: list[str] = []
        state = {"b": 0, "i": 0, "code": 0, "math": 0, "sub": 0, "sup": 0}
        link: str | None = None
        for tok in re.split(r"(<[^>]+>)", markup):
            if not tok:
                continue
            if tok.startswith("<"):
                t = tok.lower()
                closing = t.startswith("</")
                name = re.match(r"</?\s*([a-z]+)", t)
                name = name.group(1) if name else ""
                if name == "span" and 'class="math"' in t:
                    state["math"] += 1
                elif name == "span" and closing:
                    state["math"] = max(0, state["math"] - 1)
                elif name in ("b", "strong"):
                    state["b"] += -1 if closing else 1
                elif name in ("i", "em"):
                    state["i"] += -1 if closing else 1
                elif name in ("code", "sub", "sup"):
                    state[name] += -1 if closing else 1
                elif name == "a":
                    if closing:
                        if link:
                            out.append("</w:hyperlink>")
                        link = None
                    else:
                        m = re.search(r'href="([^"]+)"', tok)
                        if m:
                            link = m.group(1)
                            out.append(f'<w:hyperlink r:id="{self.hyperlink_rid(html.unescape(link))}">')
                elif name == "br":
                    out.append("<w:r><w:br/></w:r>")
                continue
            text = html.unescape(tok)
            rpr = base
            if state["b"] > 0:
                rpr += "<w:b/>"
            if state["i"] > 0:
                rpr += "<w:i/>"
            if state["code"] > 0:
                rpr += '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:color w:val="2B3A67"/><w:sz w:val="19"/>'
            if state["math"] > 0:
                rpr += '<w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/>'
            if state["sub"] > 0:
                rpr += '<w:vertAlign w:val="subscript"/>'
            if state["sup"] > 0:
                rpr += '<w:vertAlign w:val="superscript"/>'
            if link:
                rpr += '<w:rStyle w:val="Hyperlink"/>'
            out.append(f'<w:r>{"<w:rPr>" + rpr + "</w:rPr>" if rpr else ""}<w:t xml:space="preserve">{x(text)}</w:t></w:r>')
        if link:
            out.append("</w:hyperlink>")
        return "".join(out)

    # ---------------------------------------------------------------- blocks
    def p(self, markup: str, style: str | None = None, extra_ppr: str = "", base_rpr: str = "") -> None:
        ppr = (f'<w:pStyle w:val="{style}"/>' if style else "") + extra_ppr
        self.body.append(f'<w:p>{"<w:pPr>" + ppr + "</w:pPr>" if ppr else ""}{self.runs(markup, base_rpr)}</w:p>')

    def heading(self, level: int, markup: str) -> None:
        self.p(markup, f"Heading{level}")

    def page_break(self) -> None:
        self.body.append('<w:p><w:r><w:br w:type="page"/></w:r></w:p>')

    def code(self, text: str) -> None:
        lines = text.split("\n")
        runs = "".join((("<w:r><w:br/></w:r>" if i else "") + f'<w:r><w:t xml:space="preserve">{x(l)}</w:t></w:r>') for i, l in enumerate(lines))
        self.body.append(f'<w:p><w:pPr><w:pStyle w:val="Code"/></w:pPr>{runs}</w:p>')

    def bullets(self, items: list[tuple[int, bool, str]]) -> None:
        if not items:
            return
        base = min(i for i, _, _ in items)
        levels: list[int] = []
        for ind, ordered, text in items:
            lvl = 0 if ind <= base else min(2, 1 + sum(1 for l in levels if l < ind and l > base))
            levels.append(ind)
            num_id = 2 if ordered else 1
            self.body.append(
                f'<w:p><w:pPr><w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="{lvl}"/><w:numId w:val="{num_id}"/></w:numPr>'
                f'<w:spacing w:after="40"/></w:pPr>{self.runs(B.inline(text))}</w:p>')

    def table(self, header: list[str], rows: list[list[str]], font_sz: int = 17, widths: list[float] | None = None, highlight_first_col: str | None = None) -> None:
        ncol = len(header)
        total = int(TEXT_WIDTH_IN * 1440)
        if not widths:
            lens = [max([len(re.sub(r"<[^>]+>", "", B.inline(c))) for c in [header[j]] + [r[j] if j < len(r) else "" for r in rows]] + [3]) for j in range(ncol)]
            lens = [min(max(l, 4), 60) for l in lens]
            s = sum(lens)
            widths = [l / s for l in lens]
        tw = [max(500, int(total * w)) for w in widths]
        tw[-1] = total - sum(tw[:-1])
        border = ''.join(f'<w:{b} w:val="single" w:sz="4" w:space="0" w:color="D9DEE6"/>' for b in ("top", "left", "bottom", "right", "insideH", "insideV"))
        out = [f'<w:tbl><w:tblPr><w:tblW w:w="{total}" w:type="dxa"/><w:tblBorders>{border}</w:tblBorders>'
               f'<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/>'
               f'<w:bottom w:w="40" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'
               + "".join(f'<w:gridCol w:w="{w}"/>' for w in tw) + "</w:tblGrid>"]

        def cell(markup: str, w: int, head: bool, shade: str | None = None) -> str:
            fill = "E8EEFB" if head else (shade or "")
            shd = f'<w:shd w:val="clear" w:color="auto" w:fill="{fill}"/>' if fill else ""
            rpr = f'<w:sz w:val="{font_sz}"/>' + ("<w:b/>" if head else "")
            return (f'<w:tc><w:tcPr><w:tcW w:w="{w}" w:type="dxa"/>{shd}</w:tcPr>'
                    f'<w:p><w:pPr><w:spacing w:before="0" w:after="0"/><w:jc w:val="left"/></w:pPr>{self.runs(markup, rpr)}</w:p></w:tc>')

        out.append('<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>' + "".join(cell(B.inline(h), tw[j], True) for j, h in enumerate(header)) + "</w:tr>")
        for r in rows:
            r = (r + [""] * ncol)[:ncol]
            shade = "EDF7F0" if highlight_first_col and highlight_first_col in r[0] else None
            out.append('<w:tr><w:trPr><w:cantSplit/></w:trPr>' + "".join(cell(B.inline(c), tw[j], False, shade) for j, c in enumerate(r)) + "</w:tr>")
        out.append("</w:tbl>")
        self.body.append("".join(out))
        self.body.append('<w:p><w:pPr><w:spacing w:before="0" w:after="60"/></w:pPr></w:p>')

    def toc(self) -> None:
        self.p("Contents", "TOCHeading")
        self.body.append(
            '<w:p><w:r><w:fldChar w:fldCharType="begin" w:dirty="true"/></w:r>'
            '<w:r><w:instrText xml:space="preserve"> TOC \\o "1-2" \\h \\z \\u </w:instrText></w:r>'
            '<w:r><w:fldChar w:fldCharType="separate"/></w:r>'
            '<w:r><w:t>Right-click and choose "Update Field" to refresh the table of contents.</w:t></w:r>'
            '<w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>')

    # ---------------------------------------------------------------- packaging
    def save(self, path: Path) -> None:
        sect = (
            '<w:sectPr><w:headerReference w:type="default" r:id="rIdHdr"/><w:footerReference w:type="default" r:id="rIdFtr"/>'
            '<w:footerReference w:type="first" r:id="rIdFtrFirst"/><w:headerReference w:type="first" r:id="rIdHdrFirst"/>'
            '<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1247" w:right="1247" w:bottom="1247" w:left="1247" w:header="567" w:footer="567" w:gutter="0"/>'
            '<w:titlePg/></w:sectPr>')
        document = (f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:document {NS}><w:body>'
                    + "".join(self.body) + sect + "</w:body></w:document>")
        rels = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
                '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
                '<Relationship Id="rIdNum" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>',
                '<Relationship Id="rIdSettings" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>',
                '<Relationship Id="rIdHdr" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>',
                '<Relationship Id="rIdHdrFirst" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header2.xml"/>',
                '<Relationship Id="rIdFtr" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>',
                '<Relationship Id="rIdFtrFirst" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer2.xml"/>']
        for rid, typ, target in self.rels:
            ext = target.endswith("|ext")
            t = target[:-4] if ext else target
            mode = ' TargetMode="External"' if ext else ""
            rels.append(f'<Relationship Id="{rid}" Type="{typ}" Target="{x(t)}"{mode}/>')
        rels.append("</Relationships>")
        now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
            z.writestr("[Content_Types].xml", CONTENT_TYPES)
            z.writestr("_rels/.rels", ROOT_RELS)
            z.writestr("docProps/core.xml", CORE.format(now=now))
            z.writestr("docProps/app.xml", APP)
            z.writestr("word/document.xml", document)
            z.writestr("word/_rels/document.xml.rels", "".join(rels))
            z.writestr("word/styles.xml", STYLES)
            z.writestr("word/numbering.xml", NUMBERING)
            z.writestr("word/settings.xml", SETTINGS)
            z.writestr("word/header1.xml", HEADER.format(text=x("CHOPPER — Second Year (Sem 3), Sprint 2 Class Project")))
            z.writestr("word/header2.xml", HEADER.format(text=""))
            z.writestr("word/footer1.xml", FOOTER)
            z.writestr("word/footer2.xml", HEADER.format(text="").replace("w:hdr", "w:ftr"))
            for name, data in self.media:
                z.writestr(f"word/media/{name}", data)


NS = ('xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
      'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" '
      'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
      'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"')

CONTENT_TYPES = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Default Extension="png" ContentType="image/png"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>
<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>
<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>
<Override PartName="/word/header2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>
<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
<Override PartName="/word/footer2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>"""

ROOT_RELS = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>"""

CORE = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<dc:title>CHOPPER — Explainable Diabetes Risk Intelligence Platform: Project Report</dc:title>
<dc:subject>Second Year (Sem 3), Sprint 2 Class Project</dc:subject>
<dc:description>Educational machine-learning project. Not a medical device.</dc:description>
<dcterms:created xsi:type="dcterms:W3CDTF">{now}</dcterms:created>
<dcterms:modified xsi:type="dcterms:W3CDTF">{now}</dcterms:modified>
</cp:coreProperties>"""

APP = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>CHOPPER report builder</Application></Properties>"""

SETTINGS = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:updateFields w:val="true"/>
<w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>"""

HEADER = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:jc w:val="right"/></w:pPr>
<w:r><w:rPr><w:color w:val="808080"/><w:sz w:val="17"/></w:rPr><w:t xml:space="preserve">{text}</w:t></w:r></w:p></w:hdr>"""

FOOTER = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:jc w:val="center"/></w:pPr>
<w:r><w:rPr><w:color w:val="808080"/><w:sz w:val="18"/></w:rPr><w:t xml:space="preserve">Page </w:t></w:r>
<w:r><w:rPr><w:color w:val="808080"/><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r>
<w:r><w:rPr><w:color w:val="808080"/><w:sz w:val="18"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>
<w:r><w:rPr><w:color w:val="808080"/><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r>
<w:r><w:rPr><w:color w:val="808080"/><w:sz w:val="18"/></w:rPr><w:t>1</w:t></w:r>
<w:r><w:rPr><w:color w:val="808080"/><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>"""

FONT = '<w:rFonts w:ascii="Segoe UI" w:hAnsi="Segoe UI" w:eastAsia="Segoe UI" w:cs="Segoe UI"/>'
HFONT = '<w:rFonts w:ascii="Segoe UI Semibold" w:hAnsi="Segoe UI Semibold" w:cs="Segoe UI Semibold"/>'
STYLES = f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr>{FONT}<w:sz w:val="21"/><w:szCs w:val="21"/><w:color w:val="1D1F23"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault>
<w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>
 <w:pPr><w:keepNext/><w:pageBreakBefore/><w:pBdr><w:bottom w:val="single" w:sz="12" w:space="4" w:color="2F5FD0"/></w:pBdr><w:spacing w:before="0" w:after="200"/><w:outlineLvl w:val="0"/></w:pPr>
 <w:rPr>{HFONT}<w:sz w:val="40"/><w:color w:val="1D1F23"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>
 <w:pPr><w:keepNext/><w:spacing w:before="280" w:after="100"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr>{HFONT}<w:sz w:val="28"/><w:color w:val="2F5FD0"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>
 <w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr>{HFONT}<w:sz w:val="23"/><w:color w:val="1D1F23"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:qFormat/>
 <w:pPr><w:spacing w:before="0" w:after="60"/></w:pPr><w:rPr><w:rFonts w:ascii="Segoe UI Light" w:hAnsi="Segoe UI Light"/><w:sz w:val="80"/><w:color w:val="1D1F23"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:qFormat/>
 <w:pPr><w:spacing w:after="300"/></w:pPr><w:rPr><w:sz w:val="32"/><w:color w:val="2F5FD0"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="TOCHeading"><w:name w:val="TOC Heading"/><w:basedOn w:val="Normal"/>
 <w:pPr><w:spacing w:after="200"/></w:pPr><w:rPr>{HFONT}<w:sz w:val="40"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="TOC1"><w:name w:val="toc 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="39"/>
 <w:pPr><w:tabs><w:tab w:val="right" w:leader="dot" w:pos="9400"/></w:tabs><w:spacing w:before="120" w:after="40"/></w:pPr><w:rPr><w:b/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="TOC2"><w:name w:val="toc 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="39"/>
 <w:pPr><w:tabs><w:tab w:val="right" w:leader="dot" w:pos="9400"/></w:tabs><w:spacing w:after="20"/><w:ind w:left="300"/></w:pPr><w:rPr><w:sz w:val="19"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Figure"><w:name w:val="Figure"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="160" w:after="40"/><w:jc w:val="center"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="caption"/><w:basedOn w:val="Normal"/><w:qFormat/>
 <w:pPr><w:spacing w:after="220"/><w:jc w:val="center"/></w:pPr><w:rPr><w:i/><w:sz w:val="18"/><w:color w:val="5D6470"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Equation"><w:name w:val="Equation"/><w:basedOn w:val="Normal"/>
 <w:pPr><w:spacing w:before="120" w:after="160"/><w:jc w:val="center"/></w:pPr><w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/><w:sz w:val="24"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Notice"><w:name w:val="Notice"/><w:basedOn w:val="Normal"/>
 <w:pPr><w:pBdr><w:top w:val="single" w:sz="4" w:space="4" w:color="E6CF86"/><w:left w:val="single" w:sz="4" w:space="4" w:color="E6CF86"/><w:bottom w:val="single" w:sz="4" w:space="4" w:color="E6CF86"/><w:right w:val="single" w:sz="4" w:space="4" w:color="E6CF86"/></w:pBdr>
 <w:shd w:val="clear" w:color="auto" w:fill="FBF6E6"/><w:spacing w:before="120" w:after="200"/></w:pPr><w:rPr><w:sz w:val="19"/><w:color w:val="5A4A12"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Highlight"><w:name w:val="Highlight box"/><w:basedOn w:val="Normal"/>
 <w:pPr><w:pBdr><w:left w:val="single" w:sz="24" w:space="6" w:color="2FA560"/></w:pBdr><w:shd w:val="clear" w:color="auto" w:fill="EDF7F0"/><w:spacing w:before="80" w:after="160"/></w:pPr><w:rPr><w:sz w:val="20"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Code"><w:name w:val="Code"/><w:basedOn w:val="Normal"/>
 <w:pPr><w:shd w:val="clear" w:color="auto" w:fill="F3F5F7"/><w:spacing w:before="80" w:after="160" w:line="240" w:lineRule="auto"/></w:pPr>
 <w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:sz w:val="16"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="720"/></w:pPr></w:style>
<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="2F5FD0"/><w:u w:val="single"/></w:rPr></w:style>
<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>
</w:styles>"""


def _lvl(i: int, fmt: str, text: str, indent: int) -> str:
    font = '<w:rPr><w:rFonts w:ascii="Symbol" w:hAnsi="Symbol" w:hint="default"/></w:rPr>' if fmt == "bullet" and i != 1 else (
        '<w:rPr><w:rFonts w:ascii="Courier New" w:hAnsi="Courier New" w:hint="default"/></w:rPr>' if fmt == "bullet" else "")
    return (f'<w:lvl w:ilvl="{i}"><w:start w:val="1"/><w:numFmt w:val="{fmt}"/><w:lvlText w:val="{text}"/><w:lvlJc w:val="left"/>'
            f'<w:pPr><w:ind w:left="{indent}" w:hanging="300"/></w:pPr>{font}</w:lvl>')


NUMBERING = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
             '<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>'
             + _lvl(0, "bullet", "", 460) + _lvl(1, "bullet", "o", 900) + _lvl(2, "bullet", "", 1340) + "</w:abstractNum>"
             '<w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/>'
             + _lvl(0, "decimal", "%1.", 460) + _lvl(1, "lowerLetter", "%2)", 900) + _lvl(2, "lowerRoman", "%3.", 1340) + "</w:abstractNum>"
             '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>')


# ======================================================================================= content
def cover(d: Doc) -> None:
    import json
    d.body.append(d.image(ROOT / "frontend" / "public" / "icons" / "icon-192x192.png", 0.8, 192, center=False))
    d.p("CHOPPER", "Title")
    d.p("Explainable Diabetes Risk Intelligence Platform — Project Report", "Subtitle")
    meta = [
        ("Course context", "Second Year · Semester 3 · Sprint 2 — Class Project"),
        ("Category", "Machine Learning · Explainable AI · Full-Stack Software Engineering"),
        ("Primary dataset", "Pima Indians Diabetes Database (768 patients, 8 clinical features)"),
        ("Models", "Logistic Regression, KNN, Decision Tree, Random Forest, XGBoost, SVM"),
        ("Stack", "Python · FastAPI · scikit-learn · SHAP/LIME · Spring Boot · PostgreSQL · Angular · Docker · Gemini"),
        ("Date", date.today().strftime("%d %B %Y")),
    ]
    d.table(["Item", "Details"], [[k, v] for k, v in meta], font_sz=19, widths=[0.24, 0.76])

    res = ROOT / "ml-service" / "results"
    sel = json.loads((res / "model_selection.json").read_text(encoding="utf-8"))
    cmp_ = json.loads((res / "comparison.json").read_text(encoding="utf-8"))
    name, t = sel["selected_display_name"], sel["selected_test_metrics"]
    wins = sum(1 for v in sel["sensitivity_analysis"].values() if v["winner"] == name)
    d.p(f"Best model: <b>{html.escape(name)}</b>", "Heading3")
    d.p(f"Six classifiers were tuned independently on 614 training patients and evaluated once on 154 untouched test patients. "
        f"<b>{html.escape(name)}</b> ranks first on the validation-only selection score (CV ROC-AUC, out-of-fold recall, F1, precision, "
        f"PR-AUC and calibration) and stays first under {wins} of {len(sel['sensitivity_analysis'])} alternative weightings. "
        f"On the test set, at its training-selected threshold of {t['threshold']:.2f}, it detects <b>{t['tp']} of {t['tp'] + t['fn']}</b> "
        f"diabetic patients (recall {t['recall']:.1%}, specificity {t['specificity']:.1%}, ROC-AUC {t['roc_auc']:.3f}, Brier {t['brier']:.3f}). "
        f"All six models are statistically close, so the evaluation protocol matters more than the algorithm.", "Highlight")
    names = {"logistic_regression": "Logistic Regression", "knn": "K-Nearest Neighbors", "decision_tree": "Decision Tree",
             "random_forest": "Random Forest", "xgboost": "XGBoost", "svm": "Support Vector Machine"}
    disp = {r["model"]: r for r in cmp_["test_table"]}
    rows = []
    for i, (k, v) in enumerate(sorted(sel["composite"].items(), key=lambda kv: -kv[1])):
        r = disp[names[k]]
        rows.append([str(i + 1), names[k] + (" ★ best" if k == sel["selected_model"] else ""), f"{v:.4f}", f"{r['ROC-AUC']:.3f}",
                     f"{r['recall']:.3f}", f"{r['specificity']:.3f}", f"{r['Brier']:.3f}"])
    d.table(["Rank", "Model", "Selection score", "Test ROC-AUC", "Test recall", "Test specificity", "Test Brier"], rows,
            widths=[0.07, 0.29, 0.14, 0.13, 0.12, 0.14, 0.11], highlight_first_col="1")
    d.p("<b>Notice:</b> This predictive engine is designed strictly for educational and academic evaluation purposes. It does not provide "
        "medical advice, clinical diagnoses, or treatment recommendations. Predictions must not be utilized as professional medical guidance.", "Notice")
    d.page_break()
    d.toc()


def build() -> Path:
    md = B.MD.read_text(encoding="utf-8")
    md = md[md.index("## Chapter 1"):]
    d = Doc()
    cover(d)
    lines = md.splitlines()
    fig = 0
    i = 0
    first_chapter = True
    while i < len(lines):
        ln = lines[i]
        s = ln.strip()
        if not s or s == "---":
            i += 1
            continue
        if s.startswith("```"):
            lang = s[3:].strip()
            j = i + 1
            block = []
            while j < len(lines) and not lines[j].strip().startswith("```"):
                block.append(lines[j])
                j += 1
            if lang == "mermaid":
                fig += 1
                d.body.append(d.image(ROOT / "docs" / "architecture.png", 6.4))
                d.p(f"Figure {fig}: CHOPPER system architecture", "Caption")
            elif not any("Offline (training)" in b for b in block):
                d.code("\n".join(block))
            i = j + 1
            continue
        if s.startswith("$$"):
            j = i
            buf = s[2:]
            while not buf.rstrip().endswith("$$") or (j == i and buf.strip() == ""):
                j += 1
                buf += " " + lines[j].strip()
            d.p(B.math_html(B.latex(buf.rstrip()[:-2])), "Equation")
            i = j + 1
            continue
        m = re.match(r"^(#{2,4})\s+(.*)$", s)
        if m:
            level = len(m.group(1)) - 1
            title = re.sub(r"^Chapter (\d+) — ", r"Chapter \1: ", m.group(2))
            if level == 1 and first_chapter:
                first_chapter = False
            d.heading(level, B.inline(title))
            i += 1
            continue
        if s.startswith("!["):
            mm = re.match(r"!\[([^\]]*)\]\(([^)]+)\)", s)
            path = (B.MD.parent / mm.group(2)).resolve()
            fig += 1
            narrow = "mobile" in path.name
            d.body.append(d.image(path, 2.7 if narrow else 6.2, 900 if narrow else 1500))
            cap = re.sub(r"^Graph (\d+)$", r"Mandatory Graph \1", mm.group(1))
            d.p(f"Figure {fig}: {html.escape(cap)}", "Caption")
            i += 1
            continue
        if s.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                rows.append(lines[i])
                i += 1
            cells = [[c.replace("\\|", "|").strip() for c in re.split(r"(?<!\\)\|", r.strip().strip("|"))] for r in rows]
            d.table(cells[0], cells[2:], font_sz=16 if len(cells[0]) > 7 else 17)
            continue
        if s.startswith(">"):
            buf = []
            while i < len(lines) and lines[i].strip().startswith(">"):
                buf.append(lines[i].strip()[1:].strip())
                i += 1
            d.p(B.inline(" ".join(buf)), "Notice")
            continue
        if re.match(r"^(\s*)([-*]|\d+\.)\s+", ln):
            items = []
            while i < len(lines):
                mm = re.match(r"^(\s*)([-*]|\d+\.)\s+(.*)$", lines[i])
                if mm:
                    items.append((len(mm.group(1)), mm.group(2)[0].isdigit(), mm.group(3)))
                    i += 1
                elif lines[i].strip() and lines[i].startswith("  ") and items:
                    ind, o, t = items[-1]
                    items[-1] = (ind, o, t + " " + lines[i].strip())
                    i += 1
                else:
                    break
            d.bullets(items)
            continue
        buf = [s]
        i += 1
        while i < len(lines) and lines[i].strip() and not re.match(r"^(#|\||!\[|```|>|\$\$|\s*([-*]|\d+\.)\s)", lines[i].strip()) and lines[i].strip() != "---":
            buf.append(lines[i].strip())
            i += 1
        d.p(B.inline(" ".join(buf)), extra_ppr='<w:jc w:val="both"/>')
    OUT.parent.mkdir(parents=True, exist_ok=True)
    d.save(OUT)
    print(f"wrote {OUT} ({OUT.stat().st_size / 1e6:.1f} MB, {len(d.media)} pictures, {sum(1 for b in d.body if b.startswith('<w:tbl>'))} tables)")
    return OUT


if __name__ == "__main__":
    build()

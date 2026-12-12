# Award reference research

How ten award-recognised sites and four award galleries informed the FRAUD / RING redesign.

## Method and limitations

- Each site was opened in headless Chrome (Playwright) at **1440 × 900** (four scroll positions) and **390 × 844** (first screen). Computed styles were read for `body`, the first `h1`/`h2`/`p`, loaded font faces, navigation link text, and counts of `<canvas>`, `<video>` and `<svg>`. Global libraries were detected from `window` (e.g. `gsap`, `Lenis`, `ScrollTrigger`, `THREE`, `barba`).
- Screenshots were reviewed for this document but are **not committed**: they are third-party material. Each entry links to the live site.
- Limitations, recorded rather than guessed:
  - **Bruno Simon**, **The Monolith Project**, **Merouane Bali** and **Lacoste Members Experience** are WebGL/canvas experiences behind an interaction gate ("Click on the spark", "Enter", a 3D scene). A headless capture sees the gate or first scene only. Observations about later interactions are limited to what the first screen shows.
  - **Dropbox Brand** and **Apart / Leclerc** showed cookie banners over part of the first screen.
  - **burocratik.com** rendered a project case (Sandclock) as its opening hero during capture. Notes describe what was served.
- Observations describe structure and behaviour. Nothing here is copied: no assets, fonts, code or layouts were taken from these sites.

---

## 1. Dropbox Brand: <https://www.dropboxbrand.com/>

| Aspect | Observation |
| --- | --- |
| Visual identity | White page with a visible blue hairline grid dividing the viewport into tiles. A single brand blue carries the headline and the grid. Each guideline area (Framework, Voice & Tone, Logo, Typography, Iconography, Color, Imagery) is a tile with its own flat colour. |
| Typography | Atlas Grotesk (body, 14 / 22 px), Sharp Grotesk variable (250–900) for display, Noto Sans Mono for technical labels. Headline set tight, large, left-aligned in one grid cell. |
| Layout / grid | The grid is the visual identity: content sits inside cells and the lines stay visible. Tall page (~2,700 px at 1440). |
| Navigation | Minimal; the tiles themselves are navigation. Scroll cue (double chevron) bottom-right. |
| Motion | CSS transitions on hover: SVG strokes draw in with `stroke-dashoffset`, fills switch to outlines, blocks translate by one cell. Custom cubic-beziers, 0.2–0.75 s. Hover effects are gated by `@media (any-hover: hover)`. |
| Interaction | Hover reveals a line-drawn version of each tile's illustration. |
| Responsive | At 390 px the grid persists as narrower columns; the headline cell spans the width. |
| **Adapt** | A visible, structural grid as part of the identity: the landing uses a faint rule grid and hairline section dividers. Line-drawing SVG as the explanatory device (hero graph edges draw in). Hover effects gated to hover-capable devices. A mono face for labels. |
| **Do not copy** | The multi-colour tile system (it conflicts with a single accent), the brand blue, the tile illustrations. |

## 2. The Symphony of Vines (Unseen Studio): <https://symphonyofvines.unseen.co/>

| Aspect | Observation |
| --- | --- |
| Visual identity | Dark, warm, photographic/3D world (canvas). A centred serif wordmark over a darkened gate scene; a single thin amber line traces a path across the screen. |
| Typography | Display serif "The Symphony of Vines" at 150 / 120 px with −4.5 px tracking. Tiny uppercase NeueMontreal section labels (9 px, 600). Bellefair body at 18 px. |
| Layout | Full-viewport scenes; the content is the scene. |
| Navigation | Almost none: studio credit and contact only. An entry consent ("Accept and continue") gates the experience. |
| Motion | The line that draws across the first scene is the narrative device: one thin stroke instead of many effects. |
| Responsive | Single viewport-height scenes (900 px document at 1440). |
| **Adapt** | A large display serif paired with tiny tracked uppercase labels: Instrument Serif headlines with IBM Plex Mono labels. One thin line as the storytelling element: the hero graph's traversal path. Restraint on a dark field. |
| **Do not copy** | The gated entry, the photographic 3D world, the warm palette, the immersive no-navigation pattern (a workstation needs immediate access). |

## 3. Charles Leclerc: Apart: <https://apart-collective.com/en/works/charles-leclerc/>

| Aspect | Observation |
| --- | --- |
| Visual identity | Black case-study page with full-bleed video (16 videos on the page), off-white text (#F1F0EE). |
| Typography | Saans and Saans Mono only. Title 80 px / −2.5 px tracking; 28 px body paragraphs; small 12 px uppercase labels in boxed tags ("IN BRIEF", "AWARDS", "CREDITS"). |
| Layout | Two columns: a narrow left column of mono metadata lists (services, awards, credits) and a wide right column of large editorial text. Very long page (~18,700 px). |
| Navigation | Small top nav (Services / Works / Contacts / language). |
| Motion | Text fades in progressively (lower lines lower opacity), video-led. |
| Responsive | Columns stack; labels keep their boxed treatment. |
| **Adapt** | The metadata-column + editorial-column split: landing sections pair a mono "spec" column (formats, limits, timings) with display-serif statements. Boxed mono labels became the `.label` / badge style. Uppercase mono for credits-style facts (hero fact row). |
| **Do not copy** | Video-heavy storytelling and the celebrity-brand tone. |

## 4. The Monolith Project: <https://themonolithproject.net/>

| Aspect | Observation |
| --- | --- |
| Visual identity | Flat grey field, one red illustrated object, "CLICK ON THE SPARK" in heavy BR Cobane. |
| Typography | A single display face (BR Cobane 900), uppercase, centred. |
| Layout | Full-screen canvases (2 canvases + video); very long scroll (~21,900 px) after entry. |
| Navigation | None visible before entry. |
| Motion | Lenis smooth scrolling. The experience begins on an explicit user action. |
| **Adapt** | Only the lesson that one clear call to action on a quiet field works: the hero has one primary CTA and one secondary text link. |
| **Do not copy** | Entry gates, smooth-scroll hijacking (Lenis), heavy canvases. The brief forbids scroll-jacking and the workstation must be instant. |

## 5. Bruno Simon: <https://bruno-simon.com/>

| Aspect | Observation |
| --- | --- |
| Visual identity | Interactive Three.js world (one full-screen canvas): a dark purple grid floor with a glowing ring at first load. |
| Typography | Playful (Amatic SC, Nunito, Pally) used sparingly inside the scene. |
| Navigation | The scene is the navigation (driving/exploring). |
| Motion | Real-time 3D. |
| **Adapt** | Treat the visual as an explorable system rather than a picture: the landing's interactive Cytoscape showcase lets visitors select vertices and see their component. A dot grid on the graph canvas backdrop. |
| **Do not copy** | The game metaphor, glow effects, playful fonts, WebGL weight. None suit an institutional analysis tool. |

## 6. Exat typeface (Hot Type): <https://exat.hottype.co/>

| Aspect | Observation |
| --- | --- |
| Visual identity | Type specimen on black with orange-red (#FF6200) statement headings, archival photography and print scans. |
| Typography | Exat in many widths and weights. Statement h2 at ~106 / 93 px, −2 px tracking. Dense multi-column body text in the same family. |
| Layout | Editorial: large statements, then 2–3 narrow text columns beside a large image. Long page (~30,000 px). |
| Navigation | One persistent CTA ("Get Font →"). |
| Motion | GSAP + ScrollTrigger + Lenis; reveals tied to scroll position. |
| **Adapt** | GSAP + ScrollTrigger reveals tied to sections (without Lenis smooth scrolling). Big statement → narrow explanatory columns rhythm for landing sections 01–07. Numbered section labels. One persistent CTA in the nav ("Open workstation"). |
| **Do not copy** | Orange accent, specimen-style type showing off, smooth-scroll. |

## 7. Merouane Bali: <https://merodev.net/>

| Aspect | Observation |
| --- | --- |
| Visual identity | Pure black screen with a single outlined "Enter" button in a pixel/techno face (Iceland). |
| Interaction | A gate before any content. |
| **Adapt** | Outlined, sharp-cornered buttons with small radii: the system uses 2–6 px radii, not pills. |
| **Do not copy** | The entry gate and the gaming typeface. |
| Limitation | Content behind the gate was not captured. |

## 8. Lacoste Members Experience: <https://membersexperience-create.lacoste.com/gb/en>

| Aspect | Observation |
| --- | --- |
| Visual identity | Saturated brand green with a subtle grid, a 3D garment (canvas), a high-contrast white serif title (FF Modern) with Mona Sans for actions. |
| Layout | Title left, product right; a single thin horizontal rule connects the two. |
| Navigation | Hamburger + centred logo; two primary actions as large text links ("CREATE / GALLERY"). |
| **Adapt** | A thin connecting rule as a compositional device (section dividers, the hero's fact row rule). Primary actions as large plain text links separated by a slash: the secondary "Explore Methodology" CTA is a text link. |
| **Do not copy** | Brand green, 3D product configurator, centred-logo nav. |

## 9. ComPsych Brand Hub (Konpo): <https://compsych.konpo.co/>

| Aspect | Observation |
| --- | --- |
| Visual identity | Soft blue gradient field with an oversized serif wordmark cropped at the bottom edge and a handwritten "Design Guidelines" overlay (Bright Clones script). |
| Typography | Beatrice (display, 69 px h2), Inter (body). |
| Stack | GSAP, ScrollTrigger, Three.js, Lenis, Barba (page transitions), Webflow. |
| **Adapt** | The oversized, edge-cropped wordmark: the landing footer sets "FRAUD / RING" at full width. The brand-hub idea of documenting the system next to the product: `design-system.md`. |
| **Do not copy** | Gradients as content, handwritten script, Barba page transitions (the Angular router handles routes; no full-page transition overlay). |

## 10. We are Büro: <https://burocratik.com/>

| Aspect | Observation |
| --- | --- |
| Visual identity | During capture the home page opened on a project case (Sandclock): a black field with a 3D crystal and rocks, plus Büro's own floating pill bar ("We are Büro / Homepage / +") at the bottom centre. |
| Typography | One family, Commercial Gräphik: h1 at 75 / 79 px with −5.3 px tracking, and a 270 px "18 Years" numeral. |
| Navigation | A compact floating bar instead of a header; a long nav list (Studios, Recognition, Work, Branding, Naming, Book…). |
| Motion | Lenis; ten canvases and six videos on the page. |
| **Adapt** | Single-family discipline: the workstation interface uses one sans (Space Grotesk) plus mono, and keeps the serif for display only. Very large numerals for key figures (overview KPIs, quality score in the display serif). |
| **Do not copy** | Floating bottom navigation (it conflicts with a workstation sidebar), emoji in headlines, heavy media. |

---

## Award galleries

| Gallery | Observed | Takeaway |
| --- | --- | --- |
| Awwwards <https://www.awwwards.com/> | Inter Tight 100–900 throughout; huge uppercase h1 (127 px) for the Site of the Day; score shown as data ("7.41 of 10"); grey #F8F8F8 field | Numbers presented as typographic data, not as widgets |
| CSS Design Awards <https://www.cssdesignawards.com/> | Open Sans on warm paper #F1EFE9; small 12 px tracked labels ("AWARDED 2026 DEC 11") | Warm paper background for a light theme: the light theme uses `#F4F2EC` |
| The FWA <https://thefwa.com/> | Geist + Geist Mono on #F3F4F6; 15 / 23 px body; mono for metadata | The sans + mono pairing for an information-dense interface |
| Webby Awards <https://www.webbyawards.com/> | aktiv-grotesk, white-on-image 52 px headlines, very long nav | A long nav is a cost; grouping matters → six labelled sidebar groups |

## What this produced

1. **Type system:** display serif (Instrument Serif) for statements and big numbers, one grotesk (Space Grotesk) for the interface, mono (IBM Plex Mono) for labels and data. This combines references 2, 3, 6 and 10 and the FWA pairing.
2. **Visible structure:** a faint rule grid and hairline dividers instead of cards with shadows (1, 8).
3. **One accent:** lime used only for the primary action, active and focus states. Every reference with a single dominant colour (1, 6, 8) reads more confident than multi-colour systems.
4. **Line as narrative:** the hero graph draws its edges, then highlights a BFS traversal component by component; the counts are computed from the drawing (1, 2).
5. **Motion budget:** GSAP + ScrollTrigger reveals only, honouring reduced motion. No smooth-scroll hijacking, no entry gates, no page-transition overlays. The workstation must open instantly. This rejects patterns from 4, 5, 7 and 9.
6. **Editorial landing rhythm:** numbered sections, statement + spec column (3, 6), full-width footer wordmark (9).
7. **Workstation density:** mono metadata, tabular numerals, labelled nav groups (galleries), and big numerals for the few headline figures (10, Awwwards).

### Explicitly rejected for FRAUD / RING

WebGL worlds and 3D product scenes; entry gates; Lenis/smooth scrolling; Barba page transitions; gradients and glow; playful, script or gaming typefaces; video backgrounds; emoji; multi-colour tile systems; floating bottom navigation; any AI-assistant styling.

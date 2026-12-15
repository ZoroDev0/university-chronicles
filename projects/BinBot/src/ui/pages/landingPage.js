// BinBot Landing Page — Smooth GPU-animated Neo-brutalist Isometric UI with crisp SVG icons
// Uses restored docs/ref 3D warehouse assets from public/assets/ref/.
import '../styles/landingPage.css'
import { db } from '../../data/db.js'
import { store, bus } from '../../state/store.js'
import { icon } from '../assets/icons.js'

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

// Crisp inline SVG icon set for the landing page (zero blurry/inconsistent emojis)
const SVG = {
  play: `<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M2.5 1.5l8 4.5-8 4.5z"/></svg>`,
  arrowUR: `<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 14L14 6M7 6h7v7"/></svg>`,
  arrowDR: `<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l8 8M14 7v7H7"/></svg>`,
  close: `<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>`,
  quote: `<svg width="42" height="32" viewBox="0 0 42 32" fill="none" stroke="#0b0f19" stroke-width="2" aria-hidden="true"><path d="M3 18c0-9 5-14 14-15v6c-5 1-7 4-7 8h7v12H3V18zm22 0c0-9 5-14 14-15v6c-5 1-7 4-7 8h7v12H25V18z"/></svg>`,
  shield: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l7 4v6c0 5-3.5 9-7 10-3.5-1-7-5-7-10V6l7-4z"/><path d="M9 12l2 2 4-4"/></svg>`,
  lock: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
  radar: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 12l6.4-6.4"/></svg>`,
  check: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12l3 3 5-6"/></svg>`,
  pin: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6-5.5-6-11a6 6 0 1 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/></svg>`,
  partnerHex: `<svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><polygon points="10,1 18,5.5 18,14.5 10,19 2,14.5 2,5.5"/></svg>`,
  partnerSq: `<svg width="15" height="15" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="14" height="14" rx="2"/></svg>`,
  partnerTri: `<svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><polygon points="10,2 19,17 1,17"/></svg>`,
  partnerRing: `<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/></svg>`,
  partnerStar: `<svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 1l2.4 6.2L19 10l-6.6 2.8L10 19l-2.4-6.2L1 10l6.6-2.8z"/></svg>`,
  partnerDot: `<svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="7" cy="10" r="4"/><circle cx="14" cy="10" r="4" opacity="0.55"/></svg>`,
}

const TESTIMONIALS = [
  {
    badge: 'S.',
    author: 'Safety Officer · ISO 3691-4 Veto Authority',
    stars: '★★★★★',
    quote:
      'BinBot refuses to trade human safety for speed. Every robot enforces a local <= 75 ms LiDAR-to-brake stop within 400 mm at 1.5 m/s, and my console can veto any zone in under 500 ms.',
  },
  {
    badge: 'D.',
    author: 'Site Director · Whitefield Bengaluru Hub',
    stars: '★★★★★',
    quote:
      'With 120 shelf-moving robots and deadlock-free total-order aisle locking, we sustain 900+ picks/hour across 200 human pickers while staying strictly inside the safety envelope.',
  },
  {
    badge: 'E.',
    author: 'Lead Systems Engineer · SEPM Case Study 22',
    stars: '★★★★★',
    quote:
      'Budgeting 38 KLOC in Embedded COCOMO (283.17 PM, 15.23 mo) funded full 64-case state-transition verification and a 3-robot pilot phase so the first floor failure never hits 120 units.',
  },
]

const FAQS = [
  {
    q: 'How does BinBot resolve the 900 picks/hour vs Safety Officer veto conflict?',
    a: 'BinBot uses Safety-Bounded Lexicographic Optimization: onboard SIL-2 safety invariants (<= 400 mm stop, <= 75 ms latency) are Tier-1 hardware constraints that throughput software can never override. 900 picks/hour across 120 robots requires only 7.5 picks/robot/hour, achieved via spatial zoning and deadlock-free scheduling rather than unsafe speed.',
  },
  {
    q: 'How is the detection-to-brake latency derived from 400 mm at 1.5 m/s?',
    a: 'Using d_total = v*t + v^2/(2a) <= 0.40 m with pod-stable emergency braking a = 4.5 m/s^2, mechanical braking takes 250 mm, leaving 150 mm for reaction latency -> 100 ms physical ceiling. BinBot sets a 75 ms (p99.99) operational target so stopping remains <= 393.75 mm even on degraded 4.0 m/s^2 floors.',
  },
  {
    q: 'How does BinBot prevent two robots from deadlocking in an aisle segment?',
    a: 'AisleLockManager eliminates Circular Wait by enforcing Strict Total Ordering (SEG-01 < SEG-02 < ... < SEG-24) with atomic all-or-nothing batch reservations and 3000 ms heartbeat leases. Offline robots have their occupied segment quarantined while forward locks release immediately.',
  },
  {
    q: 'Why was Embedded COCOMO chosen over Semi-Detached for 38 KLOC?',
    a: 'Semi-Detached predicts 176.39 PM (15.28 mo, ~12 engineers), underbudgeting safety verification by 106.78 PM (37.7%). Embedded mode predicts 283.17 PM (~19 engineers) in the same 15.23-month schedule, funding formal proofs, HIL braking tests, and 64-case FSM testing.',
  },
  {
    q: 'How does phased commissioning prevent a 120-robot Day-1 failure?',
    a: 'BinBot rolls out in gated phases: Phase 0 Shadow Sim -> Phase 1 Pilot (3 robots, 1.0 m/s cap) -> Phase 2 Single Zone (15) -> Phase 3 Half Floor (60) -> Phase 4 Full Fleet (120). The first live failure involves at most 3 robots, with joint Safety/Director gates and instant rollback.',
  },
]

export function mountLandingPage({ onEnter }) {
  const el = document.createElement('section')
  el.className = 'bb-landing'
  el.id = 'bb-landing'
  el.setAttribute('aria-label', 'BinBot Landing Page')
  document.body.appendChild(el)

  let activeQuote = 0
  let openFaq = 0
  let observer = null

  function bindScrollReveal() {
    observer?.disconnect()
    const targets = [...el.querySelectorAll('[data-reveal]')]
    if (!('IntersectionObserver' in window)) {
      targets.forEach((t) => t.classList.add('is-revealed'))
      return
    }
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed')
            observer.unobserve(entry.target)
          }
        }
      },
      { root: el, rootMargin: '0px 0px -40px 0px', threshold: 0.08 },
    )
    targets.forEach((t) => observer.observe(t))
  }

  function render({ signedOut = false } = {}) {
    const sites = db.sites()
    const siteOptions = sites
      .map(
        (s) =>
          `<option value="${s.id}" ${store.state.siteId === s.id ? 'selected' : ''}>${s.id} — ${esc(s.name)}</option>`,
      )
      .join('')

    const q = TESTIMONIALS[activeQuote]

    el.innerHTML = `
      <!-- HERO + NAV -->
      <div class="bb-lp-hero-bg">
        <div class="bb-lp-container">
          <header class="bb-lp-nav">
            <a class="bb-lp-brand" href="#bb-top">
              ${icon('logoCube', 30)}
              <span>BinBot</span>
            </a>
            <nav class="bb-lp-links" aria-label="Primary">
              <a href="#bb-services">Services</a>
              <a href="#bb-process">Process</a>
              <a href="#bb-why">Why BinBot</a>
              <a href="#bb-safety">Safety</a>
              <a href="#bb-faq">FAQ</a>
            </nav>
            <button class="bb-lp-login-btn" type="button" id="lp-open-login">Login</button>
          </header>

          ${
            signedOut
              ? `<div class="bb-lp-signout-banner" data-reveal>
                   <span>Signed out safely from BinBot Control Tower. Click Login or Get Started to resume operations.</span>
                   <button class="bb-lp-login-btn" type="button" id="lp-relogin" style="padding:7px 16px">Sign In</button>
                 </div>`
              : ''
          }

          <div class="bb-lp-hero" id="bb-top">
            <h1 class="bb-lp-h1" data-reveal style="--delay:0ms">Full Robotic<br/>Fulfilment Solution</h1>
            <p class="bb-lp-sub" data-reveal style="--delay:80ms">
              Orchestrating <b>120 shelf-moving robots</b> alongside <b>200 human pickers</b> across India's
              premier hubs — uniting <b>900 picks/hour</b> throughput with a hard <b>400 mm / &le; 75 ms</b> safety halo.
            </p>
            <div class="bb-lp-hero-ctas" data-reveal style="--delay:150ms">
              <button class="bb-lp-btn-brutal" type="button" id="lp-get-started">Get Started</button>
              <button class="bb-lp-btn-play" type="button" id="lp-watch-demo">
                <span class="bb-lp-play-circle">${SVG.play}</span>
                <span>Open CS-22 Control Tower</span>
              </button>
            </div>

            <!-- 3D Isometric Showcase using docs/ref assets -->
            <div class="bb-lp-hero-visual">
              <div class="bb-lp-shot" data-launch-site="WH-01" data-reveal style="--delay:180ms">
                <img src="./assets/ref/02_wh01_forklift_selected.jpg" alt="Bhiwandi Mumbai Fleet Control" decoding="async" />
                <div class="bb-lp-shot__cap">
                  <span>WH-01 Bhiwandi, Mumbai</span>
                  <span class="bb-lp-shot__tag">DEPOT</span>
                </div>
              </div>
              <div class="bb-lp-shot bb-lp-shot--main" data-launch-site="WH-02" data-reveal style="--delay:240ms">
                <img src="./assets/ref/01_wh01_overview.jpg" alt="BinBot 3D Warehouse Control Tower Overview" decoding="async" />
                <div class="bb-lp-shot__cap">
                  <span>Live 3D Pan-India Control Tower · 120 Robots</span>
                  <span class="bb-lp-shot__tag">900 PICKS/HR</span>
                </div>
              </div>
              <div class="bb-lp-shot" data-launch-site="WH-04" data-reveal style="--delay:300ms">
                <img src="./assets/ref/12_wh04_truck_docking_path.jpg" alt="Kundli Delhi NCR Cross-Dock" decoding="async" />
                <div class="bb-lp-shot__cap">
                  <span>WH-04 Kundli, Delhi NCR</span>
                  <span class="bb-lp-shot__tag">CROSS-DOCK</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TRUSTED PARTNERS STRIP -->
      <section class="bb-lp-clients">
        <div class="bb-lp-container" data-reveal>
          <div class="bb-lp-clients__label">
            Trusted Across <b>5 Indian Fulfilment Hubs</b> &amp; Leading Logistics Networks
          </div>
          <div class="bb-lp-logos">
            <span class="bb-lp-logo-item">${SVG.partnerHex} Reliance Retail</span>
            <span class="bb-lp-logo-item">${SVG.partnerSq} Tata Croma</span>
            <span class="bb-lp-logo-item">${SVG.partnerTri} Blue Dart</span>
            <span class="bb-lp-logo-item">${SVG.partnerRing} Delhivery</span>
            <span class="bb-lp-logo-item">${SVG.partnerStar} TCI Express</span>
            <span class="bb-lp-logo-item">${SVG.partnerDot} BigBasket</span>
          </div>
        </div>
      </section>

      <!-- SKY-BLUE SOLUTIONS BAND -->
      <section class="bb-lp-blue-band" id="bb-services">
        <button class="bb-lp-float-badge" type="button" id="lp-float-launch">Launch<br/>3D Map</button>
        <div class="bb-lp-container">
          <h2 class="bb-lp-h2" data-reveal>We Provide Safe And<br/>Reliable Robotic Solutions</h2>
          <div class="bb-lp-cards-4">
            <button class="bb-lp-service-card" type="button" data-launch-site="WH-05" data-reveal style="--delay:0ms">
              <div class="bb-lp-service-card__img-wrap">
                <img class="bb-lp-service-card__img" src="./assets/ref/23_wh05_overview.jpg" alt="Shamshabad Robotics Hub" loading="lazy" decoding="async" />
              </div>
              <div class="bb-lp-service-card__foot">
                <div>
                  <div class="bb-lp-service-card__title">Shamshabad<br/>Robotics Hub</div>
                  <div class="bb-lp-service-card__sub">WH-05 · Hyderabad TS</div>
                </div>
                <span class="bb-lp-arrow-circle">${SVG.arrowUR}</span>
              </div>
            </button>

            <button class="bb-lp-service-card" type="button" data-launch-site="WH-03" data-reveal style="--delay:80ms">
              <div class="bb-lp-service-card__img-wrap">
                <img class="bb-lp-service-card__img" src="./assets/ref/17_wh03_overview.jpg" alt="Sriperumbudur Cold Chain" loading="lazy" decoding="async" />
              </div>
              <div class="bb-lp-service-card__foot">
                <div>
                  <div class="bb-lp-service-card__title">Sriperumbudur<br/>Cold Chain</div>
                  <div class="bb-lp-service-card__sub">WH-03 · Chennai TN</div>
                </div>
                <span class="bb-lp-arrow-circle">${SVG.arrowUR}</span>
              </div>
            </button>

            <button class="bb-lp-service-card" type="button" data-launch-site="WH-04" data-reveal style="--delay:160ms">
              <div class="bb-lp-service-card__img-wrap">
                <img class="bb-lp-service-card__img" src="./assets/ref/21_wh04_overview.jpg" alt="Kundli Cross-Dock" loading="lazy" decoding="async" />
              </div>
              <div class="bb-lp-service-card__foot">
                <div>
                  <div class="bb-lp-service-card__title">Kundli<br/>Cross-Dock</div>
                  <div class="bb-lp-service-card__sub">WH-04 · Delhi NCR</div>
                </div>
                <span class="bb-lp-arrow-circle">${SVG.arrowUR}</span>
              </div>
            </button>

            <button class="bb-lp-service-card" type="button" id="lp-card-safety" data-reveal style="--delay:240ms">
              <div class="bb-lp-service-card__img-wrap">
                <img class="bb-lp-service-card__img" src="./assets/ref/24_wh05_forklift.jpg" alt="Aisle Locking & Safety" loading="lazy" decoding="async" />
              </div>
              <div class="bb-lp-service-card__foot">
                <div>
                  <div class="bb-lp-service-card__title">Aisle Safety<br/>&amp; 64-Case FSM</div>
                  <div class="bb-lp-service-card__sub">CS-22 Live Panel</div>
                </div>
                <span class="bb-lp-arrow-circle">${SVG.arrowUR}</span>
              </div>
            </button>
          </div>
        </div>
      </section>

      <!-- SPLIT SHOWCASE -->
      <section class="bb-lp-split-section" id="bb-process">
        <div class="bb-lp-container">
          <h2 class="bb-lp-h2" style="margin-bottom:28px" data-reveal>
            Safe Reliable<br/><span style="padding-left:64px">Fulfilment Solutions</span>
          </h2>
          <div class="bb-lp-split-grid">
            <img class="bb-lp-framed-img" src="./assets/ref/15_wh02_overview.jpg" alt="Whitefield Distribution Centre Bengaluru" loading="lazy" decoding="async" data-reveal style="--delay:60ms" />
            <div data-reveal style="--delay:140ms">
              <p style="font-size:15px;line-height:1.7;color:#1e293b;margin:0 0 24px">
                Deadlock-free total-order aisle locking coordinates <b>120 shelf-moving robots</b> across
                <b>WH-02 Whitefield, Bengaluru</b> and four sister hubs. Phased commissioning starts with
                <b>3 pilot robots</b> so the first live failure never impacts 120 units.
              </p>
              <button class="bb-lp-btn-brutal" type="button" data-launch-site="WH-02">
                <span>Explore Whitefield Hub</span> ${SVG.arrowUR}
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- SKY-BLUE TESTIMONIAL SLIDER -->
      <section class="bb-lp-quote-wrap">
        <div class="bb-lp-container" data-reveal>
          <div class="bb-lp-quote-box">
            <div>${SVG.quote}</div>
            <p class="bb-lp-quote-text" id="lp-quote-text">${esc(q.quote)}</p>
            <div class="bb-lp-quote-foot">
              <div class="bb-lp-quote-author">
                <div class="bb-lp-quote-avatar" id="lp-quote-badge">${esc(q.badge)}</div>
                <div>
                  <div style="font-size:14.5px;font-weight:800;color:#0b0f19" id="lp-quote-author">${esc(q.author)}</div>
                  <div style="font-size:13px;letter-spacing:2px;color:#0b0f19">${q.stars}</div>
                </div>
              </div>
              <div class="bb-lp-quote-dots" role="tablist" aria-label="Stakeholder perspectives">
                ${TESTIMONIALS.map(
                  (_, i) =>
                    `<button class="bb-lp-quote-dot ${i === activeQuote ? 'is-active' : ''}" type="button" data-quote="${i}" aria-label="Quote ${i + 1}"></button>`,
                ).join('')}
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- WHY CHOOSE US 2x2 -->
      <section class="bb-lp-why" id="bb-why">
        <div class="bb-lp-container">
          <div class="bb-lp-why-grid">
            <div data-reveal>
              <h2 class="bb-lp-h2" style="margin-bottom:16px">Why choose BinBot<br/>for your warehouse</h2>
              <p style="font-size:14.5px;line-height:1.65;color:#334155;margin:0 0 26px">
                Engineered under Embedded COCOMO (38 KLOC, 283.17 PM) to guarantee safety compliance,
                zero aisle deadlocks, and full 3D operational visibility.
              </p>
              <button class="bb-lp-btn-brutal" type="button" id="lp-why-launch">Launch Control Tower</button>
            </div>

            <div class="bb-lp-features-2x2">
              <div class="bb-lp-feat" data-reveal style="--delay:40ms">
                <div class="bb-lp-feat__ico">${SVG.shield}</div>
                <div>
                  <div class="bb-lp-feat__title">400 mm Safety Halo</div>
                  <div class="bb-lp-feat__desc">Local SIL-2 LiDAR-to-brake stop in &le; 75 ms at 1.5 m/s with instant Safety Officer veto.</div>
                </div>
              </div>
              <div class="bb-lp-feat" data-reveal style="--delay:100ms">
                <div class="bb-lp-feat__ico">${SVG.lock}</div>
                <div>
                  <div class="bb-lp-feat__title">Deadlock-Free Locking</div>
                  <div class="bb-lp-feat__desc">Strict total-order batch reservations break circular wait across all 24 aisle segments.</div>
                </div>
              </div>
              <div class="bb-lp-feat" data-reveal style="--delay:160ms">
                <div class="bb-lp-feat__ico">${SVG.radar}</div>
                <div>
                  <div class="bb-lp-feat__title">Live 3D Order Tracking</div>
                  <div class="bb-lp-feat__desc">Interactive digital twin across Mumbai, Bengaluru, Chennai, Delhi NCR &amp; Hyderabad.</div>
                </div>
              </div>
              <div class="bb-lp-feat" data-reveal style="--delay:220ms">
                <div class="bb-lp-feat__ico">${SVG.check}</div>
                <div>
                  <div class="bb-lp-feat__title">64-Case FSM Verified</div>
                  <div class="bb-lp-feat__desc">All 15 valid and 49 invalid state transitions tested to eliminate Fault-bypass defects.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- EMERGENCY SAFETY SOLUTIONS -->
      <section class="bb-lp-emergency" id="bb-safety">
        <div class="bb-lp-container">
          <div class="bb-lp-emergency-grid">
            <div data-reveal>
              <h2 class="bb-lp-h2" style="margin-bottom:16px">Emergency<br/>Safety Solutions<br/>for Floor Control</h2>
              <p style="font-size:14px;line-height:1.65;color:#1e293b;margin:0">
                When a robot loses heartbeat mid-task, onboard watchdogs engage STO braking within 75 ms,
                quarantine only the occupied segment, and free forward locks so surrounding robots reroute safely.
              </p>
            </div>
            <div style="position:relative" data-reveal style="--delay:100ms">
              <img class="bb-lp-framed-img" src="./assets/ref/08_wh04_charger_panel.jpg" alt="Fault & Recovery Telemetry" loading="lazy" decoding="async" />
              <button class="bb-lp-float-badge" type="button" id="lp-test-safety" style="top:-26px;right:-22px">
                Test<br/>Safety
              </button>
            </div>
            <ul class="bb-lp-emergency-list" data-reveal style="--delay:180ms">
              <li>&le; 75 ms Detection-to-Brake</li>
              <li>&le; 400 mm Stopping Distance</li>
              <li>Instant Segment Quarantine</li>
              <li>3 &rarr; 15 &rarr; 60 &rarr; 120 Phased Rollout</li>
            </ul>
          </div>
        </div>
      </section>

      <!-- INTERACTIVE FAQ ACCORDION -->
      <section class="bb-lp-faq" id="bb-faq">
        <div class="bb-lp-container">
          <h2 class="bb-lp-h2" style="text-align:center;margin-bottom:36px" data-reveal>Frequently Asked<br/>Questions</h2>
          <div class="bb-lp-faq-list">
            ${FAQS.map(
              (item, i) => `
              <div class="bb-lp-faq-item ${i === openFaq ? 'is-open' : ''}" data-faq="${i}" data-reveal style="--delay:${i * 50}ms">
                <button class="bb-lp-faq-q" type="button" aria-expanded="${i === openFaq}">
                  <span>${esc(item.q)}</span>
                  <span class="bb-lp-faq-chev">${SVG.arrowDR}</span>
                </button>
                <div class="bb-lp-faq-body">
                  <div class="bb-lp-faq-a">
                    <div class="bb-lp-faq-a-inner">${esc(item.a)}</div>
                  </div>
                </div>
              </div>`,
            ).join('')}
          </div>
        </div>
      </section>

      <!-- LET'S CONNECT BANNER -->
      <section class="bb-lp-connect-wrap">
        <div class="bb-lp-container" data-reveal>
          <div class="bb-lp-connect">
            <div>
              <h2 class="bb-lp-h2" style="margin-bottom:12px">Let's Connect</h2>
              <p style="font-size:14.5px;line-height:1.6;color:#0b0f19;margin:0;font-weight:500">
                Receive BinBot safety audit reports, commissioning phase updates, and India hub telemetry digests.
              </p>
              <form class="bb-lp-subscribe" id="lp-sub-form">
                <input type="email" id="lp-sub-email" placeholder="Enter Mail Address (e.g. sasanka@binbot.in)" required />
                <button type="submit">Subscribe</button>
              </form>
              <div id="lp-sub-msg" style="font-size:13px;font-weight:700;color:#0b0f19;margin-top:10px;min-height:18px"></div>
            </div>
            <img class="bb-lp-framed-img" src="./assets/ref/22_flyover_city_wh05.jpg" alt="Pan-India BinBot Flyover" loading="lazy" decoding="async" style="box-shadow:6px 6px 0 #0b0f19;max-height:220px" />
          </div>
        </div>
      </section>

      <!-- FOOTER -->
      <footer class="bb-lp-footer">
        <div class="bb-lp-container">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:32px;flex-wrap:wrap;gap:12px">
            <div class="bb-lp-brand">${icon('logoCube', 28)}<span>BinBot</span></div>
            <div style="font-size:13px;font-weight:700;color:#334155">Operator: ${esc(db.user.name)} · Case Study No. 22</div>
          </div>
          <div class="bb-lp-footer-grid">
            <div>
              <h4>India HQ Address</h4>
              <p>ITPL Main Rd, Whitefield<br/>Bengaluru, Karnataka 560066</p>
              <button class="bb-lp-flink" type="button" data-launch-site="WH-02" style="font-weight:700;color:#0b0f19;margin-top:8px">
                ${SVG.pin} <span>Open in 3D Map</span>
              </button>
            </div>
            <div>
              <h4>Indian Hubs</h4>
              ${sites
                .map(
                  (s) =>
                    `<button class="bb-lp-flink" type="button" data-launch-site="${s.id}">${s.id} · ${esc(s.name)}</button>`,
                )
                .join('')}
            </div>
            <div>
              <h4>SEPM Modules</h4>
              <button class="bb-lp-flink" type="button" id="lp-foot-cs22">COCOMO Estimation (38 KLOC)</button>
              <button class="bb-lp-flink" type="button" id="lp-foot-safety">400 mm Safety Simulator</button>
              <button class="bb-lp-flink" type="button" id="lp-foot-fsm">64-Case FSM Test Matrix</button>
              <button class="bb-lp-flink" type="button" id="lp-foot-login">Operator Sign In</button>
            </div>
            <div>
              <h4>Contact</h4>
              <p>+91 80 4120 9000</p>
              <p>${esc(db.user.email)}</p>
            </div>
          </div>
          <div class="bb-lp-footer-bottom">
            <span>Copyright &copy; 2026 BinBot India. All rights reserved.</span>
            <span>ISO 3691-4 · IEC 61508 SIL-2 · Embedded COCOMO</span>
          </div>
        </div>
      </footer>

      <!-- HIGH-CONTRAST OPERATOR LOGIN MODAL -->
      <div class="bb-lp-login-backdrop" id="lp-login-modal" hidden>
        <form class="bb-lp-login-card" id="lp-login-form">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px">
            <div>
              <div style="font-size:19px;font-weight:800;color:#0b0f19">BinBot Operator Login</div>
              <div style="font-size:12px;font-weight:600;color:#475569;margin-top:2px">Pan-India 3D Control Tower</div>
            </div>
            <button type="button" class="bb-lp-login-close" id="lp-login-close" aria-label="Close login">${SVG.close}</button>
          </div>
          <div class="bb-lp-login-field">
            <label for="lp-in-name">Operator Name</label>
            <input id="lp-in-name" type="text" value="${esc(db.user.name)}" placeholder="Enter operator name" required />
          </div>
          <div class="bb-lp-login-field">
            <label for="lp-in-email">Work Email</label>
            <input id="lp-in-email" type="email" value="${esc(db.user.email)}" placeholder="name@binbot.in" required />
          </div>
          <div class="bb-lp-login-field">
            <label for="lp-in-site">Starting Indian Fulfilment Hub</label>
            <select id="lp-in-site">${siteOptions}</select>
          </div>
          <button class="bb-lp-btn-brutal bb-lp-btn-brutal--dark" type="submit" style="width:100%;margin-top:8px">
            Sign In as ${esc(db.user.name)} &amp; Enter 3D Tower
          </button>
        </form>
      </div>
    `

    const loginModal = el.querySelector('#lp-login-modal')

    function enterApp({ siteId, openPanel = false } = {}) {
      const nameVal = el.querySelector('#lp-in-name')?.value.trim()
      const emailVal = el.querySelector('#lp-in-email')?.value.trim()
      if (nameVal) db.user.name = nameVal
      if (emailVal) db.user.email = emailVal
      bus.emit('user:updated', db.user)

      const chosen = siteId || el.querySelector('#lp-in-site')?.value || store.state.siteId
      if (chosen && db.site(chosen)) store.setSite(chosen)

      loginModal.hidden = true
      observer?.disconnect()
      el.hidden = true
      onEnter?.({ openPanel })
    }

    // Login modal triggers
    const openLogin = () => {
      loginModal.hidden = false
      el.querySelector('#lp-in-name')?.focus()
    }
    el.querySelector('#lp-open-login').addEventListener('click', openLogin)
    el.querySelector('#lp-relogin')?.addEventListener('click', openLogin)
    el.querySelector('#lp-foot-login').addEventListener('click', openLogin)
    el.querySelector('#lp-login-close').addEventListener('click', () => (loginModal.hidden = true))
    loginModal.addEventListener('click', (e) => {
      if (e.target === loginModal) loginModal.hidden = true
    })
    el.querySelector('#lp-login-form').addEventListener('submit', (e) => {
      e.preventDefault()
      enterApp()
    })

    // Primary launch buttons
    el.querySelector('#lp-get-started').addEventListener('click', () => enterApp())
    el.querySelector('#lp-watch-demo').addEventListener('click', () => enterApp({ openPanel: true }))
    el.querySelector('#lp-float-launch').addEventListener('click', () => enterApp())
    el.querySelector('#lp-why-launch').addEventListener('click', () => enterApp())
    el.querySelector('#lp-card-safety').addEventListener('click', () => enterApp({ openPanel: true }))
    el.querySelector('#lp-test-safety').addEventListener('click', () => enterApp({ openPanel: true }))
    el.querySelector('#lp-foot-cs22').addEventListener('click', () => enterApp({ openPanel: true }))
    el.querySelector('#lp-foot-safety').addEventListener('click', () => enterApp({ openPanel: true }))
    el.querySelector('#lp-foot-fsm').addEventListener('click', () => enterApp({ openPanel: true }))

    // Site cards & hub links
    el.querySelectorAll('[data-launch-site]').forEach((node) => {
      node.addEventListener('click', () => enterApp({ siteId: node.dataset.launchSite }))
    })

    // Smooth cross-fading testimonial pagination
    const quoteTextEl = el.querySelector('#lp-quote-text')
    const quoteBadgeEl = el.querySelector('#lp-quote-badge')
    const quoteAuthorEl = el.querySelector('#lp-quote-author')
    el.querySelectorAll('[data-quote]').forEach((dot) => {
      dot.addEventListener('click', () => {
        const nextIdx = Number(dot.dataset.quote)
        if (nextIdx === activeQuote) return
        activeQuote = nextIdx
        const nextQ = TESTIMONIALS[activeQuote]
        quoteTextEl.classList.add('is-switching')
        setTimeout(() => {
          quoteTextEl.textContent = nextQ.quote
          quoteBadgeEl.textContent = nextQ.badge
          quoteAuthorEl.textContent = nextQ.author
          quoteTextEl.classList.remove('is-switching')
        }, 160)
        el.querySelectorAll('[data-quote]').forEach((d, idx) => d.classList.toggle('is-active', idx === activeQuote))
      })
    })

    // Smooth FAQ accordion
    el.querySelectorAll('[data-faq]').forEach((item) => {
      item.querySelector('.bb-lp-faq-q').addEventListener('click', () => {
        const idx = Number(item.dataset.faq)
        openFaq = openFaq === idx ? -1 : idx
        el.querySelectorAll('[data-faq]').forEach((other, j) => {
          const active = j === openFaq
          other.classList.toggle('is-open', active)
          other.querySelector('.bb-lp-faq-q').setAttribute('aria-expanded', String(active))
        })
      })
    })

    // Newsletter subscribe
    el.querySelector('#lp-sub-form').addEventListener('submit', (e) => {
      e.preventDefault()
      const email = el.querySelector('#lp-sub-email').value.trim()
      el.querySelector('#lp-sub-msg').textContent = `Subscribed ${email} to BinBot India Safety & Telemetry updates.`
      el.querySelector('#lp-sub-email').value = ''
    })

    bindScrollReveal()
  }

  return {
    show(opts = {}) {
      render(opts)
      el.hidden = false
      el.scrollTop = 0
    },
    hide() {
      observer?.disconnect()
      el.hidden = true
    },
  }
}

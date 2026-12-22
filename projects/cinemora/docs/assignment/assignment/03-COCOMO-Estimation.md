# COCOMO Cost, Effort & Schedule Estimation
## CINEMORA — Intelligent Movie Streaming & Discovery Platform

**Models Applied:** Basic COCOMO (81), Intermediate COCOMO (81), and COCOMO II (Post-Architecture)  
**Basis of Estimate:** Actual measured Lines of Code (LOC) from the CINEMORA repository

---

## 1. Measured Codebase Size (Source Metrics)

The following metrics were extracted directly from the CINEMORA workspace (`backend/` and `frontend/`):

| Subsystem / Layer | Language / Type | File Count | Lines of Code (LOC) | Share of Prod LOC |
|---|---|---:|---:|---:|
| Backend API & RAG Engine (`src/main/java`) | Java 21 | 115 | 5,079 | 35.77% |
| Frontend Application Logic (`src/app/**/*.ts`) | TypeScript | 48 | 4,704 | 33.13% |
| Frontend Styling & Design System (`*.scss`) | SCSS | 16 | 2,761 | 19.44% |
| Frontend Templates (`*.html`) | HTML | 10 | 927 | 6.53% |
| Database Schema & Seed Migrations (`db/migration`) | SQL (MySQL 8) | 2 | 616 | 4.34% |
| Backend Configuration (`application*.yml`) | YAML | 3 | 113 | 0.80% |
| **Total Production Codebase** | **All Production** | **194** | **14,200** | **100.00%** |
| Backend Automated Tests (`src/test/java`) | Java (JUnit 5) | 12 | 886 | — |
| Frontend Automated Tests (`*.spec.ts`) | TypeScript (Vitest) | 5 | 389 | — |
| **Grand Total (Production + Tests)** | **Full Repository** | **211** | **15,475** | — |

> **Primary Size Metric Used:** $\text{KLOC} = 14.20$ (Production Source Code; test suites are accounted for within COCOMO's standard Integration & Testing phase allocation of ~16–20% of effort).

---

## 2. Mode Selection Justification

CINEMORA is classified as a **Semi-Detached** project under COCOMO 81 because:
- It combines well-understood web application patterns (REST CRUD, Angular SPA, MySQL relational persistence) with moderately complex, tightly integrated subsystems: a custom **RAG vector retrieval pipeline** (`com.cinemora.ai`), **adaptive HLS streaming with MP4 failover**, **server-side JWT revocation & maturity enforcement**, and **GSAP/Lenis scroll choreography**.
- It is neither a simple standalone CRUD app (**Organic**) nor a safety-critical real-time embedded system (**Embedded**).

---

## 3. Basic COCOMO (1981) Estimation

### Formulas
- **Effort (Person-Months):** $E = a \times (\text{KLOC})^b$
- **Development Time (Months):** $D = c \times E^d$
- **Average Team Size (Persons):** $P = E / D$
- **Productivity (LOC / PM):** $\text{Prod} = \text{LOC} / E$

### Comparison Across All Three Modes ($\text{KLOC} = 14.20$)

| Project Mode | $a$ | $b$ | $c$ | $d$ | Effort ($E$) | Time ($D$) | Avg. Staff ($P$) | Productivity |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Organic | 2.4 | 1.05 | 2.5 | 0.38 | 38.91 PM | 10.05 mo | ~4 devs | 364.9 LOC/PM |
| **Semi-Detached (Selected)** | **3.0** | **1.12** | **2.5** | **0.35** | **58.57 PM** | **10.39 mo** | **~6 devs** | **242.4 LOC/PM** |
| Embedded | 3.6 | 1.20 | 2.5 | 0.32 | 86.91 PM | 10.43 mo | ~8 devs | 163.4 LOC/PM |

### Step-by-Step Calculation (Semi-Detached)
1. $\text{KLOC}^{1.12} = 14.20^{1.12} = 19.5237$
2. $E = 3.0 \times 19.5237 = \mathbf{58.57\text{ Person-Months}}$
3. $D = 2.5 \times (58.57)^{0.35} = 2.5 \times 4.1561 = \mathbf{10.39\text{ Months}}$
4. $P = 58.57 / 10.39 = \mathbf{5.64 \approx 6\text{ Developers}}$

---

## 4. Intermediate COCOMO (1981) Estimation

Intermediate COCOMO refines Basic COCOMO by applying an **Effort Adjustment Factor (EAF)** derived from 15 Cost Drivers reflecting CINEMORA's modern stack (Spring Boot 3.5, Angular 22, Docker, Flyway, automated JUnit/Vitest suites).

### Formula
$$E_{\text{int}} = a_i \times (\text{KLOC})^{b_i} \times \text{EAF}$$
For Semi-Detached mode: $a_i = 3.0,\; b_i = 1.12$.

### 15 Cost Drivers Assessment for CINEMORA

| Category | Driver | Rating | Multiplier | Justification for CINEMORA |
|---|---|---|---:|---|
| **Product** | RELY (Required Reliability) | Nominal | 1.00 | Streaming/academic platform; standard error recovery & fallbacks |
| **Product** | DATA (Database Size) | Nominal | 1.00 | 18 normalized MySQL tables + vector embeddings BLOBs |
| **Product** | CPLX (Product Complexity) | High | 1.15 | RAG retrieval, cosine index, citation grounding, HLS failover, JWT revocation |
| **Hardware** | TIME (Execution Time Constraint) | Nominal | 1.00 | Standard web latency budgets; no hard real-time OS constraints |
| **Hardware** | STOR (Main Storage Constraint) | Nominal | 1.00 | In-memory cosine vector cache is compact for catalogue scale |
| **Hardware** | VIRT (Virtual Machine Volatility) | Low | 0.87 | Stable Dockerized JVM 21 + Nginx + MySQL 8 runtime |
| **Hardware** | TURN (Turnaround Time) | Low | 0.87 | Fast local Vite/Angular & Maven hot-reload feedback loops |
| **Personnel** | ACAP (Analyst Capability) | High | 0.86 | Clean domain-driven modular architecture & strict DTO layering |
| **Personnel** | AEXP (Applications Experience) | Nominal | 1.00 | Standard familiarity with web streaming & AI APIs |
| **Personnel** | PCAP (Programmer Capability) | High | 0.86 | Idiomatic Java 21 records, Angular 22 signals, reactive forms |
| **Personnel** | VEXP (Platform Experience) | Nominal | 1.00 | Standard Docker, MySQL, and Spring Boot environment |
| **Personnel** | LEXP (Language Experience) | High | 0.95 | Strong Java 21 and TypeScript proficiency |
| **Project** | MODP (Modern Practices) | High | 0.91 | Flyway migrations, stateless JWT, standalone components, 94 automated tests |
| **Project** | TOOL (Use of Software Tools) | High | 0.91 | Angular CLI, Maven Wrapper, Docker Compose, Spring AI, Vitest, JUnit 5 |
| **Project** | SCED (Schedule Constraint) | Nominal | 1.00 | Balanced academic semester timeline |

### EAF & Adjusted Results
- $\text{EAF} = 1.00 \times 1.00 \times 1.15 \times 1.00 \times 1.00 \times 0.87 \times 0.87 \times 0.86 \times 1.00 \times 0.86 \times 1.00 \times 0.95 \times 0.91 \times 0.91 \times 1.00 = \mathbf{0.506}$
- **Adjusted Effort:** $E_{\text{int}} = 58.57 \times 0.506 = \mathbf{29.64\text{ Person-Months}}$
- **Adjusted Development Time:** $D_{\text{int}} = 2.5 \times (29.64)^{0.35} = 2.5 \times 3.2746 = \mathbf{8.19\text{ Months}}$
- **Average Team Size:** $P_{\text{int}} = 29.64 / 8.19 = \mathbf{3.62 \approx 4\text{ Developers}}$
- **Adjusted Productivity:** $14,200 / 29.64 = \mathbf{479.1\text{ LOC/PM}}$

---

## 5. COCOMO II (Post-Architecture Model) Cross-Check

COCOMO II accounts for modern reuse, architecture resolution, and process maturity:

$$PM = A \times (\text{KLOC})^{B} \times \prod EM_i, \qquad B = 0.91 + 0.01 \times \sum_{j=1}^{5} SF_j$$

| Scale Factor | Rating | Value |
|---|---|---:|
| PREC (Precedentedness) | Nominal | 3.72 |
| FLEX (Development Flexibility) | High | 2.03 |
| RESL (Architecture / Risk Resolution) | High | 2.83 |
| TEAM (Team Cohesion) | High | 2.19 |
| PMAT (Process Maturity) | Nominal | 4.68 |
| **Sum of Scale Factors ($\sum SF_j$)** | — | **15.45** |

- **Scale Exponent:** $B = 0.91 + 0.01 \times 15.45 = \mathbf{1.0645}$
- **Nominal Effort:** $PM_{\text{nom}} = 2.94 \times (14.20)^{1.0645} = 2.94 \times 16.8504 = \mathbf{49.54\text{ PM}}$
- **Adjusted Effort (with combined modern tooling/capability $\prod EM_i = 0.65$):** $PM_{\text{adj}} = 49.54 \times 0.65 = \mathbf{32.20\text{ PM}}$
- **Schedule:** $TDEV = 3.67 \times (32.20)^{0.28 + 0.2(1.0645 - 0.91)} = 3.67 \times (32.20)^{0.3109} = \mathbf{10.80\text{ Months}}$

---

## 6. Phase-Wise Effort Distribution & Cost Estimate

Applying standard COCOMO Semi-Detached phase distribution to the Intermediate COCOMO estimate (**29.64 PM**):

| SDLC Phase | % of Effort | Effort (PM) | Est. Cost (@ \$4,500/PM) | Est. Cost (INR @ ₹80,000/PM) |
|---|---:|---:|---:|---:|
| Plans & Requirements (SRS, Architecture) | 7% | 2.07 PM | \$9,315 | ₹1,65,600 |
| Product Design (DB Schema, UML, UI/UX) | 17% | 5.04 PM | \$22,680 | ₹4,03,200 |
| Programming (Backend, Frontend, RAG AI) | 52% | 15.41 PM | \$69,345 | ₹12,32,800 |
| Integration & Testing (94 Tests, QA) | 24% | 7.12 PM | \$32,040 | ₹5,69,600 |
| **Total Estimated Effort & Cost** | **100%** | **29.64 PM** | **\$133,380** | **₹23,71,200** |

> *Note:* In an academic or solo/small-team rapid development context utilizing Spring Boot starters, Angular CLI, and AI-assisted tooling, wall-clock calendar duration compresses significantly compared to traditional enterprise COCOMO baselines, while the relative phase ratios (52% coding, 24% testing, 17% design, 7% requirements) remain an accurate planning guide.

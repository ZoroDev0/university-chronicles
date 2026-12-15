# Deliverable 1: Estimation Report — BinBot (38 KLOC)

**System:** BinBot — Warehouse Management for a Robotic Fulfilment Centre  
**Given Project Size:** $38\text{ KLOC}$  
**Model:** Basic COCOMO (Boehm, 1981)  
**Verified in Code:** [`src/core/cocomo.js`](../../src/core/cocomo.js)

---

## 1. Basic COCOMO Equations & Coefficients

Basic COCOMO computes Effort ($E$ in Person-Months), Development Duration ($D$ in Calendar Months), Average Staffing ($P$ in Persons), and Productivity ($\text{KLOC/PM}$) using:

$$E = a_b \cdot (\text{KLOC})^{b_b}$$
$$D = c_b \cdot E^{d_b}$$
$$P = \frac{E}{D}, \qquad \text{Productivity} = \frac{\text{KLOC}}{E}$$

| Mode | $a_b$ | $b_b$ | $c_b$ | $d_b$ |
|---|---:|---:|---:|---:|
| **Semi-Detached** | 3.0 | 1.12 | 2.5 | 0.35 |
| **Embedded** | 3.6 | 1.20 | 2.5 | 0.32 |

---

## 2. Step-by-Step Calculations for 38 KLOC

### 2.1 Semi-Detached Mode
1. **Effort ($E$):**
   $$E = 3.0 \times (38)^{1.12} = 3.0 \times 58.7973 = \mathbf{176.39\text{ Person-Months}}$$
2. **Development Duration ($D$):**
   $$D = 2.5 \times (176.3920)^{0.35} = 2.5 \times 6.1132 = \mathbf{15.28\text{ Months}}$$
3. **Average Staffing ($P$):**
   $$P = \frac{176.3920}{15.2830} = \mathbf{11.54\text{ Persons}} \quad (\approx 12\text{ engineers})$$
4. **Productivity:**
   $$\text{Productivity} = \frac{38}{176.3920} = \mathbf{0.2154\text{ KLOC/PM}}$$

### 2.2 Embedded Mode
1. **Effort ($E$):**
   $$E = 3.6 \times (38)^{1.20} = 3.6 \times 78.6575 = \mathbf{283.17\text{ Person-Months}}$$
2. **Development Duration ($D$):**
   $$D = 2.5 \times (283.1671)^{0.32} = 2.5 \times 6.0905 = \mathbf{15.23\text{ Months}}$$
3. **Average Staffing ($P$):**
   $$P = \frac{283.1671}{15.2263} = \mathbf{18.60\text{ Persons}} \quad (\approx 19\text{ engineers})$$
4. **Productivity:**
   $$\text{Productivity} = \frac{38}{283.1671} = \mathbf{0.1342\text{ KLOC/PM}}$$

---

## 3. Side-by-Side Comparison

| Metric | Semi-Detached | Embedded | Difference (Embedded vs Semi-Detached) |
|---|---:|---:|---:|
| **Effort ($E$)** | 176.39 PM | **283.17 PM** | +106.78 PM (+60.5%) |
| **Duration ($D$)** | 15.28 months | **15.23 months** | −0.05 months (virtually identical) |
| **Average Staffing ($P$)** | 11.54 (~12) | **18.60 (~19)** | +7.06 engineers (+61.1%) |
| **Productivity** | 0.2154 KLOC/PM | **0.1342 KLOC/PM** | −37.7% lines/PM (higher verification rigor) |

---

## 4. Defended Recommendation: Embedded Mode

**Recommendation:** Adopt **Embedded Mode (283.17 PM, 15.23 months, ~19 engineers)** for BinBot.

### Technical & Safety Justification
1. **Hard Real-Time Physical Coupling:** BinBot controls 120 physical shelf-moving robots operating beside 200 human pickers. Enforcing a complete halt within **400 mm at 1.5 m/s** imposes a strict **$\le 75\text{ ms}$ operational ($\le 100\text{ ms}$ physical ceiling)** detection-to-brake latency across LiDAR perception, safety PLC logic, and electromechanical brake actuators. This is the defining criterion of Boehm's *Embedded* class: tight hardware, timing, and operational constraints where software defects cause physical injury.
2. **Non-Negotiable Safety Compliance & Formal Verification:** The Safety Officer holds absolute veto power. Satisfying ISO 3691-4 (driverless industrial trucks) and IEC 61508 SIL-2 requires formal deadlock-freedom proofs, exhaustive 64-case state-transition verification (including all 49 invalid transitions), hardware-in-the-loop (HIL) braking tests, and phased commissioning gates. This verification overhead is why Embedded productivity ($0.134\text{ KLOC/PM}$) is lower than Semi-Detached ($0.215\text{ KLOC/PM}$).
3. **Why Semi-Detached Is Indefensible Here:** Choosing Semi-Detached budgets only 176.39 PM — an **underestimation of 106.78 PM (37.7% shortfall)**. In safety-critical projects, staffing shortfalls do not cut features cleanly; they compress testing, formal verification, and fault-recovery hardening, pushing defects onto the live warehouse floor where a single missed braking deadline risks human injury and triggers an immediate Safety Officer shutdown.
4. **Schedule Insight:** Notably, both modes yield virtually the same calendar duration (~15.2 months). Selecting Embedded mode does **not** delay the launch date — it funds the 7 additional specialist engineers (safety systems, real-time firmware, formal QA/simulation, industrial networking) needed to deliver safely on schedule.

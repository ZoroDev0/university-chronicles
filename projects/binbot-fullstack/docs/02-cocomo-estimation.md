# 02 — Basic COCOMO Effort & Schedule Estimation

**Project:** BINBOT — Warehouse Management System for a Robotic Fulfilment Centre  
**Estimated Software Size:** `38 KLOC` (38,000 delivered source instructions, per Case Study 22 specification)

---

## 1. Basic COCOMO Model Formulation

Barry Boehm's Basic COCOMO (Constructive Cost Model) estimates software development effort ($E$, in person-months), development duration ($D$, in calendar months), and average staffing ($P$, in persons) from estimated size in thousands of lines of code ($\text{KLOC}$):

$$E = a_b \times (\text{KLOC})^{b_b}$$

$$D = c_b \times (E)^{d_b}$$

$$P = \frac{E}{D}$$

### Mode Coefficients

| Mode | $a_b$ | $b_b$ | $c_b$ | $d_b$ | Typical Applicability |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Semi-Detached** | 3.0 | 1.12 | 2.5 | 0.35 | Intermediate complexity systems with mixed experience and moderate constraints (e.g., WMS dashboards, reporting, task queues). |
| **Embedded** | 3.6 | 1.20 | 2.5 | 0.32 | Tightly coupled hardware/software, real-time, and safety-critical control systems (e.g., autonomous robot floor control, safety interlocks, aisle locking). |

---

## 2. Step-by-Step Calculations (Size = 38 KLOC)

### A. Semi-Detached Mode

1. **Effort ($E$):**
   $$E = 3.0 \times (38)^{1.12} = 3.0 \times 58.7959 \approx \mathbf{176.39\text{ person-months}}$$

2. **Development Time ($D$):**
   $$D = 2.5 \times (176.39)^{0.35} = 2.5 \times 6.1128 \approx \mathbf{15.28\text{ months}}$$

3. **Average Staffing ($P$):**
   $$P = \frac{176.39}{15.28} \approx \mathbf{11.54\text{ people}}$$

---

### B. Embedded Mode

1. **Effort ($E$):**
   $$E = 3.6 \times (38)^{1.20} = 3.6 \times 78.6596 \approx \mathbf{283.17\text{ person-months}}$$

2. **Development Time ($D$):**
   $$D = 2.5 \times (283.17)^{0.32} = 2.5 \times 6.0906 \approx \mathbf{15.23\text{ months}}$$

3. **Average Staffing ($P$):**
   $$P = \frac{283.17}{15.23} \approx \mathbf{18.60\text{ people}}$$

---

## 3. Summary Comparison Table

| Metric | Semi-Detached Mode | Embedded Mode | Difference (Embedded vs Semi-Detached) |
| :--- | :---: | :---: | :---: |
| **Estimated Size** | 38 KLOC | 38 KLOC | — |
| **Effort (Person-Months)** | **176.39 PM** | **283.17 PM** | +106.78 PM (+60.5%) |
| **Development Time (Months)** | **15.28 months** | **15.23 months** | -0.05 months (nearly identical schedule) |
| **Average Staffing (Persons)** | **11.54 people** | **18.60 people** | +7.06 people (+61.2%) |

---

## 4. Engineering Mode Selection Rationale

1. **Why Embedded Mode is More Defensible for Safety-Critical Floor Control:**
   - Autonomous shelf-moving robots operate at `1.5 m/s` in aisles shared with 200 human pickers under a `400 mm` separation constraint.
   - Real-time aisle reservation integrity, deadlock prevention, safety-interlock enforcement, fail-safe communication handling, and fault reconciliation impose strict hardware/timing constraints, extensive verification, and formal traceability.
   - Embedded mode captures the ~60% additional engineering, verification, and QA effort (`283.17 PM`, ~19 engineers) required for safety-critical control subsystems.

2. **Where Semi-Detached Mode is Reasonable:**
   - Higher-level warehouse management modules—such as analytics dashboards, operator UI views, historical event-log browsers, and administrative settings—do not directly actuate physical motors or braking hardware.
   - Semi-detached mode (`176.39 PM`, ~12 engineers) is a reasonable baseline for those non-safety-critical management and visualization layers.

3. **Recommended Hybrid Governance:**
   - Budget and staff the safety-critical floor-control core (state machine, aisle locking, safety interlock, fault reconciliation) under **Embedded Mode** assumptions, while managing the web dashboard and reporting layers under **Semi-Detached Mode** assumptions.

---

## 5. Estimation Disclaimer

> **Important:** Basic COCOMO is a **macro-level cost and schedule estimation model** derived from historical project data. It is **not** a safety certification, verification method, or proof that the resulting software meets physical robotic safety standards (such as ISO 3691-4 or IEC 61508). Furthermore, this academic prototype implements a compact simulation subset built by a 4-member student team, whereas the 38 KLOC figure represents the full production-scale warehouse system described in Case Study 22.

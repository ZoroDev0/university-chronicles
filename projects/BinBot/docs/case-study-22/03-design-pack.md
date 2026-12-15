# Deliverable 3: Software Design & UML Pack — BinBot

**System:** BinBot — Warehouse Management for a Robotic Fulfilment Centre  
**Reference Implementation:** [`src/core/aisleLockManager.js`](../../src/core/aisleLockManager.js), [`src/core/robotStateMachine.js`](../../src/core/robotStateMachine.js)

---

## 1. Deadlock-Free Aisle-Segment Locking Design (Formal Argument)

### 1.1 Why Simple Segment Locking Deadlocks
In a warehouse with 120 robots sharing narrow single-lane aisle segments, a naive "lock-as-you-go" protocol (robot A holds `SEG-02` and requests `SEG-03` while robot B holds `SEG-03` and requests `SEG-02`) immediately deadlocks head-to-head.

### 1.2 Locking Protocol: *Strict Total Ordering + Atomic All-or-Nothing Batch Acquisition + Lease Watchdog*
1. **Canonical Total Order:** Every aisle segment in the warehouse is assigned a unique, immutable integer rank: $\text{SEG-01} < \text{SEG-02} < \dots < \text{SEG-24}$.
2. **Atomic Batch Reservation (`acquireBatch`):** Before entering a multi-segment aisle corridor, a robot submits its required segment set $S$ to the Lock Coordinator in **strictly ascending rank order**. The coordinator validates all $s \in S$ in a single atomic critical section:
   - If every $s \in S$ is `FREE`, all segments in $S$ are granted simultaneously with a $3000\text{ ms}$ lease.
   - If any $s \in S$ is `LOCKED` or `QUARANTINED`, **zero** locks are granted (no partial hold), and the robot waits in a non-blocking staging bay or selects an alternate corridor.
3. **Lease Watchdog & Quarantine:** If a robot goes offline mid-corridor, its forward unentered locks are freed immediately while its physically occupied segment is marked `QUARANTINED` so oncoming robots reroute instead of waiting indefinitely.

### 1.3 Formal Deadlock-Freedom Argument (Coffman's Four Conditions)
Deadlock can occur if and only if all four Coffman conditions hold simultaneously:
1. **Mutual Exclusion:** Holds (physically required — two robots cannot occupy the same aisle segment).
2. **No Preemption:** Holds (a physical robot cannot be teleported out of a segment).
3. **Hold and Wait:** **Broken for corridor entry** by Atomic All-or-Nothing Batch Acquisition (a robot never holds a subset of corridor segments while blocking for the rest).
4. **Circular Wait:** **Structurally Eliminated** by Strict Total Ordering. Suppose for contradiction that a deadlock cycle $R_1 \to R_2 \to \dots \to R_k \to R_1$ exists, where $R_i$ holds segment $s_i$ and waits for segment $s_{i+1}$ held by $R_{i+1}$. Because every robot acquires segments strictly in ascending rank order, we must have:
   $$\text{rank}(s_1) < \text{rank}(s_2) < \dots < \text{rank}(s_k) < \text{rank}(s_1)$$
   which implies $\text{rank}(s_1) < \text{rank}(s_1)$, a **contradiction**. Therefore, no circular wait can ever form, and the locking design is **provably deadlock-free**.

---

## 2. UML State Diagram — BinBot Robot Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Idle

    Idle --> Assigned : task_allocated
    Assigned --> Moving : path_locked_and_dispatched
    Moving --> Lifting : arrived_at_pod
    Lifting --> Transporting : pod_lifted_and_secured
    Transporting --> Delivering : arrived_at_pick_station
    Delivering --> Idle : pick_confirmed_and_pod_stowed

    Idle --> Fault : hw_fault / heartbeat_loss
    Assigned --> Fault : comms_loss / lock_timeout
    Moving --> Fault : estop / offline_mid_transit
    Lifting --> Fault : lift_actuator_fault
    Transporting --> Fault : estop / offline_with_pod
    Delivering --> Fault : station_interlock_fault

    Fault --> Recovery : diagnostics_passed_and_cleared
    Recovery --> Idle : homing_complete_locks_released
    Recovery --> Fault : recovery_self_test_failed
```

---

## 3. UML Sequence Diagram — Mid-Task Offline Fault & Recovery

```mermaid
sequenceDiagram
    autonumber
    participant Bot as Robot (BB-014)
    participant PLC as Onboard Safety PLC
    participant Broker as Edge Floor Broker
    participant Lock as AisleLockManager
    participant WMS as BinBot WMS / Task Allocator
    participant Ops as Floor Operator / Safety Console

    Note over Bot,WMS: Robot is in Transporting state holding SEG-05 (occupied) & SEG-06 (reserved)
    Bot--xBroker: Heartbeat lost (3x 500 ms = 1500 ms timeout)
    PLC->>Bot: Local watchdog expired -> Engage STO Brake (<= 75 ms)
    Broker->>WMS: Event: RobotOffline(BB-014, lastSeg=SEG-05)
    WMS->>WMS: Transition BB-014: Transporting -> Fault
    WMS->>Lock: handleRobotFault(BB-014, occupied=SEG-05)
    Lock-->>WMS: SEG-05 = QUARANTINED, SEG-06 = FREE (reroute enabled)
    WMS->>WMS: Re-queue unpicked orders & reroute nearby robots
    WMS->>Ops: Raise Recovery Ticket (BB-014 at SEG-05)

    Ops->>Bot: Inspect pod, restore comms & run diagnostics
    Bot->>Broker: DiagnosticsOK + Heartbeat Restored
    Broker->>WMS: RequestRecovery(BB-014)
    WMS->>WMS: Transition BB-014: Fault -> Recovery
    Bot->>WMS: HomingComplete & PodSecured
    WMS->>Lock: release(BB-014) -> Clear SEG-05 QUARANTINE
    WMS->>WMS: Transition BB-014: Recovery -> Idle
    Ops-->>WMS: Recovery Verified (BB-014 available for tasks)
```

---

## 4. UML Deployment Diagram — Fulfilment Centre Floor Network

```mermaid
flowchart TD
    subgraph FloorRobot["Onboard Robot Node (x120 AMRs)"]
        LiDAR["Safety LiDAR (40 Hz)"]
        SafetyPLC["Safety PLC (SIL-2, <=75ms STO)"]
        DriveCtrl["Motion & FSM Controller"]
        LiDAR --> SafetyPLC
        SafetyPLC --> DriveCtrl
    end

    subgraph EdgeNet["Redundant Floor Network (Dual-Band Wi-Fi 6E + Private 5G)"]
        AP1["Industrial APs (Zone A-D)"]
        SafetyNet["Hardwired E-Stop / Safety Gateway"]
    end

    subgraph EdgeCluster["On-Premise Edge Server Cluster (Active-Standby HA)"]
        Broker["MQTT / gRPC Telemetry Broker"]
        LockSvc["AisleLockManager (In-Memory Raft)"]
        TaskSvc["Task Allocator & Fleet Coordinator"]
    end

    subgraph ControlTower["Operations & Safety Control Tower"]
        WT3D["BinBot · WareTrack 3D Web UI"]
        VetoConsole["Safety Officer Veto Console"]
        AuditDB["Time-Series & Audit Telemetry DB"]
    end

    DriveCtrl <-->|"Heartbeat 500ms / Commands"| AP1
    SafetyPLC -.->|"Independent E-Stop Interlock"| SafetyNet
    AP1 <--> Broker
    SafetyNet --> VetoConsole
    Broker <--> LockSvc
    Broker <--> TaskSvc
    TaskSvc <--> WT3D
    TaskSvc --> AuditDB
    VetoConsole -->|"Hard Override Halt"| SafetyNet
    VetoConsole -->|"Software Floor Pause"| TaskSvc
```

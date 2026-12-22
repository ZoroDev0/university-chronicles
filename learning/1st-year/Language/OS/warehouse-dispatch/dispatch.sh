#!/usr/bin/env bash
set -euo pipefail

# Usage:
#   ./dispatch.sh fcfs
#   ./dispatch.sh sjf
#   ./dispatch.sh priority
#   ./dispatch.sh rr 2          # RR with time-quantum = 2
#
# Input file:
#   packages.txt  -> Columns: ID AT BT P
#
# Outputs:
#   - Pretty table with CT/TAT/WT
#   - ASCII Gantt chart
#   - Reports: high_priority.txt, daily_avg.txt, anomalies.txt

ALGO="${1:-}"
Q="${2:-2}"              # quantum default for RR
INPUT="packages.txt"

if [[ -z "${ALGO}" ]]; then
  echo "ERROR: Algorithm not specified. Use: fcfs | sjf | priority | rr <q>"
  exit 1
fi

if [[ ! -f "${INPUT}" ]]; then
  echo "ERROR: ${INPUT} not found."
  exit 1
fi

# ---- sanitize & validate to temp ----
CLEAN="$(mktemp)"
awk '
  BEGIN{ bad=0 }
  /^[[:space:]]*#/ || NF==0 { next }
  {
    if (NF<4){ printf("Bad line (expect 4 fields): %s %s %s %s\n",$1,$2,$3,$4) > "/dev/stderr"; bad=1; next }
    id=$1; at=$2; bt=$3; p=$4;
    if (at!~/^[0-9]+$/ || bt!~/^[0-9]+$/ || p!~/^[0-9]+$/){
      printf("Non-integer field in line: %s %s %s %s\n",id,at,bt,p) > "/dev/stderr"; bad=1; next
    }
    print id, at, bt, p
    cnt[id]++
  }
  END{
    for(i in cnt) if(cnt[i]>1) printf("DUPLICATE ID: %s appears %d times\n",i,cnt[i]) > "anomalies.txt"
    if(bad) exit 2
  }
' "${INPUT}" > "${CLEAN}" || { echo "Aborting due to bad input." >&2; exit 2; }

# ---- core AWK engine ----
awk -v algo="${ALGO}" -v q="${Q}" '
function push(idx,   s){ ready[++rq_count]=idx }                  # queue append
function pop_sjf(    i, pick){                                    # pick shortest BT among arrived
  pick=0
  for(i=1;i<=rq_count;i++){
    j=ready[i]
    if(finished[j]) continue
    if(arrived[j] && (pick==0 || bt_rem[j] < bt_rem[pick] || (bt_rem[j]==bt_rem[pick] && at[j]<at[pick]))){
      pick=j
    }
  }
  return pick
}
function pop_pri(    i, pick){                                    # pick highest priority (lowest number)
  pick=0
  for(i=1;i<=rq_count;i++){
    j=ready[i]
    if(finished[j]) continue
    if(arrived[j] &&
      (pick==0 || pri[j] < pri[pick] || (pri[j]==pri[pick] && at[j]<at[pick]))){
      pick=j
    }
  }
  return pick
}
function any_left(   i){ for(i=1;i<=N;i++) if(!finished[i]) return 1; return 0 }
function enqueue_new(t, i){ for(i=1;i<=N;i++) if(!arrived[i] && at[i]<=t){ arrived[i]=1; push(i) } }
function pick_fcfs(  i, pick){
  pick=0
  for(i=1;i<=rq_count;i++){
    j=ready[i]
    if(finished[j]) continue
    if(arrived[j]){
      if(pick==0 || at[j]<at[pick]) pick=j
      else if(at[j]==at[pick] && ord[j]<ord[pick]) pick=j
    }
  }
  return pick
}
function reset_ready(){ delete ready; rq_count=0; for(i=1;i<=N;i++) if(arrived[i] && !finished[i]) push(i) }

BEGIN{
  # read all rows
}
{
  N++; id[N]=$1; at[N]=$2+0; bt[N]=$3+0; pri[N]=$4+0; bt_rem[N]=bt[N]; ord[N]=N
}
END{
  if(N==0){ print "No jobs."; exit }

  # sort by arrival then order to get deterministic FCFS base
  # (simple stable selection for small N)
  for(i=1;i<=N;i++){
    for(j=i+1;j<=N;j++){
      if(at[j]<at[i] || (at[j]==at[i] && ord[j]<ord[i])){
        tmp=at[i]; at[i]=at[j]; at[j]=tmp
        tmp=id[i]; id[i]=id[j]; id[j]=tmp
        tmp=bt[i]; bt[i]=bt[j]; bt[j]=tmp
        tmp=pri[i]; pri[i]=pri[j]; pri[j]=tmp
        tmp=bt_rem[i]; bt_rem[i]=bt_rem[j]; bt_rem[j]=tmp
        tmp=ord[i]; ord[i]=ord[j]; ord[j]=tmp
      }
    }
  }

  # initialize
  t=0; done=0; rq_count=0
  for(i=1;i<=N;i++){ arrived[i]=0; finished[i]=0; ct[i]=tat[i]=wt[i]=0 }

  # main loop
  if(algo=="rr"){
    # Round Robin preemptive
    if(q<1) q=1
    # start at earliest arrival
    t=at[1]
    enqueue_new(t)
    while(any_left()){
      # find the first ready & unfinished in arrival order
      pick=0
      for(i=1;i<=N;i++) if(arrived[i] && !finished[i]) { pick=i; break }
      if(pick==0){ t++; enqueue_new(t); continue }

      slice = (bt_rem[pick] < q ? bt_rem[pick] : q)
      # gantt segment
      gantt[++g]=sprintf("[%d-%d]:%s", t, t+slice, id[pick])
      t += slice
      bt_rem[pick]-=slice
      enqueue_new(t)
      if(bt_rem[pick]==0){ finished[pick]=1; ct[pick]=t }
      # rotate: move this job behind others that are arrived & unfinished
      # (we simply continue; the pick loop always starts from earliest index)
    }
  }
  else if(algo=="sjf" || algo=="priority" || algo=="fcfs"){
    # Non-preemptive family
    t = at[1]
    enqueue_new(t)

    while(any_left()){
      pick=0
      if(algo=="fcfs")      pick=pick_fcfs()
      else if(algo=="sjf")  pick=pop_sjf()
      else                  pick=pop_pri()

      if(pick==0){ t++; enqueue_new(t); continue }

      # run to completion
      start=t; finish=t+bt_rem[pick]
      gantt[++g]=sprintf("[%d-%d]:%s", start, finish, id[pick])
      t=finish
      bt_rem[pick]=0
      finished[pick]=1
      ct[pick]=t
      enqueue_new(t)
    }
  }
  else{
    printf("Unknown algo: %s\n", algo) > "/dev/stderr"; exit 3
  }

  # metrics
  total_tat=total_wt=0
  for(i=1;i<=N;i++){
    tat[i]=ct[i]-at[i]
    wt[i]=tat[i]-bt[i]
    total_tat+=tat[i]; total_wt+=wt[i]
  }
  avg_tat = total_tat/N
  avg_wt  = total_wt/N

  # --- print table ---
  printf("\nAlgorithm: %s\n", toupper(algo))
  printf("ID       AT   BT    P    CT    TAT   WT\n")
  printf("--------------------------------------------\n")
  for(i=1;i<=N;i++){
    printf("%-7s %3d  %3d  %3d  %4d   %4d  %4d\n", id[i], at[i], bt[i], pri[i], ct[i], tat[i], wt[i])
  }
  printf("--------------------------------------------\n")
  printf("Average TAT = %.2f, Average WT = %.2f\n", avg_tat, avg_wt)

  # --- ASCII Gantt ---
  printf("\nGantt Chart:\n")
  line=""
  for(k=1;k<=g;k++){
    if(k>1) line=line" | "
    line=line gantt[k]
  }
  print line

  # --- Reports ---
  # 1) high priority
  hp="high_priority.txt"
  print "High Priority (P=0):" > hp
  for(i=1;i<=N;i++) if(pri[i]==0) printf("%s AT=%d BT=%d\n", id[i], at[i], bt[i]) >> hp

  # 2) daily average (treat AT as day-time units)
  da="daily_avg.txt"
  printf("Average TAT: %.2f\nAverage WT: %.2f\n", avg_tat, avg_wt) > da

  # 3) anomalies appended earlier if duplicates/non-integers
  if (system("[ -s anomalies.txt ]") != 0){
    print "No anomalies." > "anomalies.txt"
  }
}
' "${CLEAN}"

rm -f "${CLEAN}"


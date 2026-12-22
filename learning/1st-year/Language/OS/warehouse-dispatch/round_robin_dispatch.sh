#!/bin/bash
# Round Robin Scheduling for macOS (Safe Version)

input="packages.txt"
quantum=2
currentTime=0

ids=($(awk 'NF>0 {print $1}' "$input"))
ats=($(awk 'NF>0 {print $2}' "$input"))
bts=($(awk 'NF>0 {print $3}' "$input"))
prs=($(awk 'NF>0 {print $4}' "$input"))

n=${#ids[@]}
remaining=("${bts[@]}")
ct=()
done=0

echo "ID    AT   BT   CT   TAT   WT"
echo "--------------------------------"

while [ $done -lt $n ]
do
    for ((i=0; i<n; i++))
    do
        at=${ats[i]:-0}
        bt=${bts[i]:-0}

        if [ "${remaining[i]}" -gt 0 ] && [ "$at" -le $currentTime ]
        then
            if [ "${remaining[i]}" -le $quantum ]; then
                currentTime=$((currentTime + ${remaining[i]}))
                ct[i]=$currentTime
                remaining[i]=0
                done=$((done+1))
            else
                remaining[i]=$((remaining[i] - quantum))
                currentTime=$((currentTime + quantum))
            fi
        fi
    done
done

for ((i=0; i<n; i++))
do
    at=${ats[i]:-0}
    bt=${bts[i]:-0}
    cti=${ct[i]:-0}

    tat=$((cti - at))
    wt=$((tat - bt))
    echo "${ids[i]}   $at   $bt   $cti   $tat   $wt"
done


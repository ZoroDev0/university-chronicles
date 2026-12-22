#!/bin/bash
# SJF Scheduling for macOS (Safe Version)

input="packages.txt"
currentTime=0
tempfile="sjf_temp.txt"
cp "$input" "$tempfile"

echo "ID    AT   BT   CT   TAT   WT"
echo "--------------------------------"

while [ -s "$tempfile" ]
do
    job=$(awk -v t=$currentTime 'NF>0 && $2 <= t {print $0}' "$tempfile" | sort -k3,3n | head -1)

    if [ -z "$job" ]; then
        currentTime=$((currentTime+1))
        continue
    fi

    id=$(echo "$job" | awk '{print $1}')
    at=$(echo "$job" | awk '{print $2}')
    bt=$(echo "$job" | awk '{print $3}')

    at=${at:-0}
    bt=${bt:-0}

    ct=$((currentTime + bt))
    tat=$((ct - at))
    wt=$((tat - bt))
    currentTime=$ct

    echo "$id   $at   $bt   $ct   $tat   $wt"

    grep -v "^$id " "$tempfile" > temp && mv temp "$tempfile"
done

rm -f "$tempfile"


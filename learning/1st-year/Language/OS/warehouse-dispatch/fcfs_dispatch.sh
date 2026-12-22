#!/bin/bash
# FCFS Scheduling for macOS

input="packages.txt"
currentTime=0

echo "ID    AT   BT   CT   TAT   WT"
echo "--------------------------------"

sort -k2,2n "$input" | while read id at bt pr
do
    # ensure numeric values (avoid unary error)
    at=${at:-0}
    bt=${bt:-0}

    if [ "$currentTime" -lt "$at" ]; then
        currentTime=$at
    fi

    ct=$((currentTime + bt))
    tat=$((ct - at))
    wt=$((tat - bt))
    currentTime=$ct

    echo "$id   $at   $bt   $ct   $tat   $wt"
done


#!/bin/bash
# Execution script for College Student Management System

echo "========================================================"
echo " Launching College Student Management System Swing GUI"
echo "========================================================"

# Detect Java runtime (prioritize Homebrew / installed JDKs over mac shim)
if [ -f "/opt/homebrew/opt/openjdk/bin/java" ]; then
    JAVA_CMD="/opt/homebrew/opt/openjdk/bin/java"
elif [ -f "/usr/local/opt/openjdk/bin/java" ]; then
    JAVA_CMD="/usr/local/opt/openjdk/bin/java"
elif [ -n "$JAVA_HOME" ] && [ -f "$JAVA_HOME/bin/java" ]; then
    JAVA_CMD="$JAVA_HOME/bin/java"
elif command -v java &> /dev/null; then
    JAVA_CMD="java"
else
    echo "[!] Error: java runtime not found."
    exit 1
fi

if [ ! -d "bin" ] || [ ! -f "bin/Main.class" ]; then
    echo "[*] Binaries not found. Compiling first..."
    ./compile.sh
fi

echo "Launching application using $JAVA_CMD..."
$JAVA_CMD -cp bin Main

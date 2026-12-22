#!/bin/bash
# Compilation script for College Student Management System

echo "========================================================"
echo " Compiling College Student Management System (Java JDK)"
echo "========================================================"

mkdir -p bin

# Detect Java compiler (prioritize Homebrew / installed JDKs over mac shim)
if [ -f "/opt/homebrew/opt/openjdk/bin/javac" ]; then
    JAVAC_CMD="/opt/homebrew/opt/openjdk/bin/javac"
elif [ -f "/usr/local/opt/openjdk/bin/javac" ]; then
    JAVAC_CMD="/usr/local/opt/openjdk/bin/javac"
elif [ -n "$JAVA_HOME" ] && [ -f "$JAVA_HOME/bin/javac" ]; then
    JAVAC_CMD="$JAVA_HOME/bin/javac"
elif command -v javac &> /dev/null; then
    JAVAC_CMD="javac"
else
    echo "[!] Error: javac compiler not found."
    exit 1
fi

echo "Using compiler: $JAVAC_CMD"
$JAVAC_CMD -d bin src/*.java src/model/*.java src/manager/*.java src/exception/*.java src/gui/*.java src/util/*.java

if [ $? -eq 0 ]; then
    echo "[✓] Compilation successful! Class files generated in 'bin/' directory."
else
    echo "[✗] Compilation failed."
    exit 1
fi

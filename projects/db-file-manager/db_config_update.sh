#!/usr/bin/env bash
# Case Study: Database Configuration Updater
# Author: Sasanka Sekhar Kundu
# Description: Automates DB configuration updates with
#              backup, logging, and cross-platform support.

set -u

CONFIG_FILE="db_config.conf"
BACKUP_FILE="db_config_backup_$(date +%Y%m%d%H%M%S).conf"
LOG_FILE="update_log.txt"

# Cross-platform sed wrapper (Linux vs macOS)
sedi() {
    if sed --version >/dev/null 2>&1; then
        # GNU sed (Linux)
        sed -i "$@"
    else
        # BSD/macOS sed
        sed -i '' "$@"
    fi
}

# Escape text for the replacement part of a sed s/// command, so values
# containing / & or \ are written as typed instead of breaking sed.
sed_escape() {
    printf '%s' "$1" | sed -e 's/[\/&]/\\&/g'
}

# Ask until a non-empty, single-line value is given ($2 = -s hides typing)
ask() {
    local prompt="$1" hide="${2:-}" value=""
    while :; do
        if [ "$hide" = "-s" ]; then
            read -r -s -p "$prompt" value; echo >&2
        else
            read -r -p "$prompt" value
        fi
        if [ -n "$value" ]; then
            printf '%s' "$value"
            return
        fi
        echo "Value cannot be empty." >&2
    done
}

# Check if config file exists
if [ ! -f "$CONFIG_FILE" ]; then
    echo "Error: $CONFIG_FILE not found!"
    exit 1
fi

# Create backup before making changes
cp "$CONFIG_FILE" "$BACKUP_FILE"
chmod 600 "$BACKUP_FILE" "$CONFIG_FILE" 2>/dev/null   # holds a password: owner only
echo "[INFO] Backup created: $BACKUP_FILE" | tee -a "$LOG_FILE"

# Take new credentials from user
NEW_HOST=$(ask "Enter new DB Host: ")
NEW_USER=$(ask "Enter new DB User: ")
NEW_PASS=$(ask "Enter new DB Password: " -s)

# 1. Substitute (s) → Update credentials
sedi "s/^host=.*/host=$(sed_escape "$NEW_HOST")/" "$CONFIG_FILE"
sedi "s/^user=.*/user=$(sed_escape "$NEW_USER")/" "$CONFIG_FILE"
sedi "s/^password=.*/password=$(sed_escape "$NEW_PASS")/" "$CONFIG_FILE"
echo "[INFO] Credentials updated" | tee -a "$LOG_FILE"

# 2. Insert (i) → Insert backup info at line 2 (only once)
if ! grep -q '^backup_host=' "$CONFIG_FILE"; then
    sedi '2i\
backup_host=192.168.1.2
' "$CONFIG_FILE"
    echo "[INFO] Backup info inserted" | tee -a "$LOG_FILE"
else
    echo "[INFO] Backup info already present" | tee -a "$LOG_FILE"
fi

# 3. Append (a) → Append connection status at end (only once)
if ! grep -q '^connection_status=' "$CONFIG_FILE"; then
    echo "connection_status=active" >> "$CONFIG_FILE"
    echo "[INFO] Connection status appended" | tee -a "$LOG_FILE"
else
    echo "[INFO] Connection status already present" | tee -a "$LOG_FILE"
fi

# 4. Delete (d) → Remove DB_NAME if present
sedi "/^db_name/d" "$CONFIG_FILE"
echo "[INFO] Old db_name entry deleted (if present)" | tee -a "$LOG_FILE"

# 5. Print (p) → Preview first 10 lines. The password is masked so it never
#    ends up in the log file.
echo "[INFO] Preview of updated config:" | tee -a "$LOG_FILE"
sed -n '1,10p' "$CONFIG_FILE" | sed 's/^password=.*/password=********/' | tee -a "$LOG_FILE"

echo "[SUCCESS] Configuration update completed."

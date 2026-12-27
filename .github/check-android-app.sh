#!/usr/bin/env bash
# Installs the app on the running emulator and checks it opens, navigates and handles Back.
set -euo pipefail

screen() {
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true
  adb shell cat /sdcard/ui.xml 2>/dev/null || true
}

expect() {
  for _ in $(seq 1 20); do
    if screen | grep -q "isn&apos;t responding\|isn't responding"; then tap "Wait"; fi
    if screen | grep -qE "$1"; then
      echo "ok: $1"
      return
    fi
    sleep 2
  done
  echo "Not on screen: $1"
  screen
  adb logcat -d | grep -iE "capacitor|chromium|AndroidRuntime" | tail -60
  exit 1
}

tap() {
  local spot
  spot=$(screen | grep -oP "(text|content-desc)=\"[^\"]*$1[^>]*?bounds=\"\[\K[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+" | head -1 | tr '][,' ' ')
  read -r x1 y1 x2 y2 <<<"$spot"
  adb shell input tap $(((x1 + x2) / 2)) $(((y1 + y2) / 2))
}

# A slow emulator can show "Pixel Launcher isn't responding" on top of the app.
adb shell settings put global hide_error_dialogs 1

adb install -r Wared.apk
adb shell am start -W -n com.wared.app/.MainActivity
expect "Welcome to Wared"
# The splash screen covers the buttons for a moment.
sleep 4
tap "Try the sample account"
expect "Good (morning|afternoon|evening), Rana"
if screen | grep -q "Get the Wared app"; then
  echo "The install message must not show inside the app"
  exit 1
fi
tap "Send money"
expect "Other contacts"
tap "Omar"
expect "Edit"
tap "Send money"
expect "Available: JD"
adb shell input keyevent KEYCODE_BACK
expect "Other contacts"
adb shell input keyevent KEYCODE_BACK
expect "Good (morning|afternoon|evening), Rana"

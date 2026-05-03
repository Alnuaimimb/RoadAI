#!/bin/bash
set -euo pipefail

cd "$(dirname "$0")"

if command -v python3 >/dev/null 2>&1; then
  exec python3 setup_wizard.py
fi

if [ -d "RoadWatch Camera.app" ]; then
  open "RoadWatch Camera.app"
  exit 0
fi

osascript -e 'display dialog "Python 3 was not found and no packaged macOS app is included yet. Re-download the kit after the macOS app template is published, or install Python 3 and run again." buttons {"OK"} default button "OK"'
exit 1

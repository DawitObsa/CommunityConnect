#!/bin/sh
# Usage: scripts/backup.sh /path/to/output.zip  (run from the project root)
set -e
rm -f "$1"
zip -qr "$1" . -x '.git/*' 'node_modules/*' '.next/*' 'coverage/*' '.env' '.env.local' '.env.*.local' '*.tsbuildinfo' 'next-env.d.ts' '*.pem' '*.key'

#!/bin/bash
# Build a Flutter web app with a custom HTML shell (e.g., admin portal).
#
# Usage:
#   bash scripts/build_admin_web.sh
#
# The custom HTML file (web/admin_index.html) is copied over the default
# index.html after the build, because Flutter always generates from
# web/index.html regardless of the entry point.
#
# Output: build/admin/

set -euo pipefail

cd "$(dirname "$0")/.."

echo "Building admin web portal..."

flutter build web \
  -t lib/main_admin.dart \
  --base-href "/admin/" \
  --output-dir=build/admin \
  --dart-define=APP_ID=com.example.admin \
  --dart-define=APP_NAME="Admin Portal" \
  --dart-define=IS_DEBUG=false

# Replace index.html with the admin version
if [ -f build/admin/admin_index.html ]; then
  cp build/admin/admin_index.html build/admin/index.html
  echo "✓ Copied admin_index.html → index.html"
fi

echo ""
echo "✓ Built to build/admin/"
echo "  Test locally: cd build/admin && python3 -m http.server 8080"

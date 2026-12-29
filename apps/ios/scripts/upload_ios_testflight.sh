#!/usr/bin/env bash
# Builds the learnfun web bundle with relative paths, copies into WebDist,
# generates icons + Xcode project via XcodeGen, archives, and uploads to TestFlight.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IOS_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
REPO_ROOT="$(cd "${IOS_ROOT}/../.." && pwd)"
APPLE_KEYS_DIR="${APPLE_KEYS_DIR:-$HOME/Documents/dev/AppleKeys}"
ENV_FILE="${APPLE_KEYS_DIR}/apple-signing.env"

if [[ -f "${ENV_FILE}" ]]; then
  # shellcheck source=/dev/null
  source "${ENV_FILE}"
fi

: "${TEAM_ID:?Missing TEAM_ID}"
: "${APP_STORE_CONNECT_KEY_ID:?Missing APP_STORE_CONNECT_KEY_ID}"
: "${APP_STORE_CONNECT_ISSUER_ID:?Missing APP_STORE_CONNECT_ISSUER_ID}"
: "${APP_STORE_CONNECT_KEY_PATH:?Missing APP_STORE_CONNECT_KEY_PATH}"

if [[ ! -f "${APP_STORE_CONNECT_KEY_PATH}" ]]; then
  echo "Error: App Store Connect key file not found at ${APP_STORE_CONNECT_KEY_PATH}" >&2
  exit 1
fi

BUNDLE_ID="${LEARNFUN_BUNDLE_ID:-com.cwmoriarty.learnfun}"
BUILD_DIR="${REPO_ROOT}/.build-artifacts/ios-testflight"
ARCHIVE_PATH="${BUILD_DIR}/learnfun.xcarchive"
EXPORT_PATH="${BUILD_DIR}/export"
EXPORT_PLIST="${BUILD_DIR}/ExportOptions.plist"
WEBDIST_DIR="${IOS_ROOT}/Resources/WebDist"

echo "=== 0. Typechecking and building offline iOS web bundle ==="
rm -rf "${WEBDIST_DIR}"
mkdir -p "${WEBDIST_DIR}"
(cd "${REPO_ROOT}" && npm run typecheck && LEARNFUN_IOS_BUNDLE=1 npx vite build --base=./ --outDir="${WEBDIST_DIR}" --emptyOutDir)

echo "=== 1. Generating AppIcon + Xcode project ==="
swift "${IOS_ROOT}/scripts/generate_icons.swift" "${IOS_ROOT}/Resources/Assets.xcassets/AppIcon.appiconset/AppIcon.png"
(cd "${IOS_ROOT}" && xcodegen generate)

rm -rf "${BUILD_DIR}"
mkdir -p "${BUILD_DIR}"

cat > "${EXPORT_PLIST}" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>method</key>
    <string>app-store-connect</string>
    <key>destination</key>
    <string>upload</string>
    <key>signingStyle</key>
    <string>automatic</string>
    <key>teamID</key>
    <string>${TEAM_ID}</string>
    <key>stripSwiftSymbols</key>
    <true/>
    <key>uploadSymbols</key>
    <true/>
    <key>manageAppVersionAndBuildNumber</key>
    <true/>
</dict>
</plist>
PLIST

echo "=== 2. Archiving learnfun (Release, iphoneos, ${BUNDLE_ID}) ==="
xcodebuild archive \
  -project "${IOS_ROOT}/learnfun.xcodeproj" \
  -scheme learnfun \
  -sdk iphoneos \
  -destination 'generic/platform=iOS' \
  -configuration Release \
  -archivePath "${ARCHIVE_PATH}" \
  PRODUCT_BUNDLE_IDENTIFIER="${BUNDLE_ID}" \
  CODE_SIGNING_ALLOWED=NO

echo "=== 3. Exporting and Uploading to TestFlight ==="
xcodebuild -exportArchive \
  -archivePath "${ARCHIVE_PATH}" \
  -exportPath "${EXPORT_PATH}" \
  -exportOptionsPlist "${EXPORT_PLIST}" \
  -allowProvisioningUpdates \
  -authenticationKeyPath "${APP_STORE_CONNECT_KEY_PATH}" \
  -authenticationKeyID "${APP_STORE_CONNECT_KEY_ID}" \
  -authenticationKeyIssuerID "${APP_STORE_CONNECT_ISSUER_ID}"

echo "Uploaded learnfun to TestFlight."

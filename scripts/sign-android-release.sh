#!/usr/bin/env bash
# Sign an unsigned APK and verify immutable release identity. Never commit keys.
set -euo pipefail
if [[ -z "$ANDROID_KEYSTORE_BASE64" || -z "$ANDROID_KEYSTORE_PASSWORD" || -z "$ANDROID_SIGNING_CERT_SHA256" || -z "$PINNED_CERT_SHA256" ]]; then
  echo "::error::Permanent signing identity not configured. Follow RELEASE.md."
  exit 1
fi
[[ "${ANDROID_SIGNING_CERT_SHA256,,}" == "${PINNED_CERT_SHA256,,}" ]]
umask 077
tmp="$(mktemp -d "$RUNNER_TEMP/salary-signing.XXXXXX")"
trap 'rm -rf "$tmp"' EXIT
printf '%s' "$ANDROID_KEYSTORE_BASE64" | base64 --decode > "$tmp/key.p12"
unset ANDROID_KEYSTORE_BASE64
sdk="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"
tools="$(find "$sdk/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -n 1)"
test -x "$tools/apksigner"
test -x "$tools/zipalign"
output_dir="${OUTPUT_DIR:-dist}"
mkdir -p "$output_dir"
"$tools/zipalign" -P 16 -f 4 android/app/build/outputs/apk/release/app-release-unsigned.apk "$tmp/aligned.apk"
"$tools/apksigner" sign --ks "$tmp/key.p12" --ks-type PKCS12 --ks-key-alias salary-anatomy --ks-pass env:ANDROID_KEYSTORE_PASSWORD --key-pass env:ANDROID_KEYSTORE_PASSWORD --out "$output_dir/salary-anatomy-$VERSION.apk" "$tmp/aligned.apk"
unset ANDROID_KEYSTORE_PASSWORD
"$tools/apksigner" verify --verbose --print-certs "$output_dir/salary-anatomy-$VERSION.apk" | tee "$output_dir/signer-certificate.txt"
actual="$(sed -n 's/^.*[Cc]ertificate SHA-256 digest: //p' "$output_dir/signer-certificate.txt" | tr -d '\r' | sort -u)"
test "${actual,,}" = "${PINNED_CERT_SHA256,,}"
"$tools/zipalign" -c -P 16 4 "$output_dir/salary-anatomy-$VERSION.apk"
rm -f "$output_dir"/*.idsig
(cd "$output_dir" && sha256sum "salary-anatomy-$VERSION.apk" > SHA256SUMS.txt)

# Salary Anatomy Android release management

The approved v0.1.1 application is distributed as an Android APK from [GitHub Releases](https://github.com/jeffthomasiii/salary-anatomy/releases) and as an installable [PWA](https://jeffthomasiii.github.io/salary-anatomy/). GitHub Actions debug artifacts remain test packages. No accounts, signing secrets, or private keys belong in the repository.

## One-time owner signing setup (Windows)

The release key belongs to **Jeff Thomas III**, the repository owner. Keep the original encrypted PKCS12 keystore and password indefinitely; Android requires the same signing identity when installing updates. Back up the keystore separately in secure encrypted storage and store the password in a password manager. Do not paste either into chat, issues, or logs.

Prerequisites: install GitHub CLI (`gh`) and JDK 17 (`keytool`) and open PowerShell. Authenticate to GitHub:

```powershell
gh auth login --hostname github.com --web
```

Review [scripts/initialize-android-signing.ps1](scripts/initialize-android-signing.ps1), then run it from your local repository:

```powershell
.\scripts\initialize-android-signing.ps1
```

The setup creates/reuses `%LOCALAPPDATA%\SalaryAnatomySigning\salary-anatomy-release.p12` (outside the repo). It asks you for a strong password without displaying it. It uploads the encrypted keystore and password directly via GitHub CLI stdin as repository Actions secrets. It pins the SHA-256 certificate fingerprint in a public repository variable, and also stores a secret copy for comparison. It refuses to replace an established certificate. **Never regenerate or delete the original key.** Re-run with the existing keystore if a secret upload fails.

The [Actions secret settings](https://github.com/jeffthomasiii/salary-anatomy/settings/secrets/actions) must contain `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, and `ANDROID_SIGNING_CERT_SHA256`. The Actions variable settings must contain `ANDROID_RELEASE_CERT_SHA256` (public certificate digest). Review repository collaborators and protect main; repository collaborators with workflow write access can alter code using secrets. Limit that access to trusted maintainers.

## Build and publish

1. Open [Mobile PWA and Android QA](https://github.com/jeffthomasiii/salary-anatomy/actions/workflows/mobile-build.yml).
2. Run workflow on the **main** branch; choose `signed-test` for a release-signed test APK without public publishing, or `publish` for public distribution.
3. Both web regression tests and Android debug build/lint must pass; the release build then runs release lint, signs with the configured permanent keystore, verifies certificate identity and alignment, and creates checksum metadata. No debug APK is published by this workflow.
4. The public release will contain the APK, SHA256SUMS.txt and signer-certificate.txt; the tag is determined from Android versionName, with release notes under `releases/`. Publish mode creates the GitHub release only after verification. Signed-test mode uploads an artifact for physical-device verification.
5. The script also accepts `-Publish`, explicitly choosing to dispatch public release after successful signing setup. Use this only when ready for public distribution.

Current version: `0.1.1`, versionCode 2. When preparing the next release, first increment both in `android/app/build.gradle`; add release notes at `releases/android-vX.Y.Z.md`; update the debug artifact name and bump the service worker cache name whenever app files change. Run QA, test the signed APK, then publish. Never overwrite a previously published release with a different APK.

## Installation

Download the release APK asset (not the source ZIP). Open it on an Android 8.0+ device. Android may require permission for the app used to download the file to install unknown apps. Only install the official APK from this repository. Compare its SHA-256 with SHA256SUMS.txt if desired. The preview debug package uses a different certificate and has to be uninstalled once before installing the first permanent signed release. Future releases use the preserved key and increased versionCode to support normal in-place updates. This is not a Google Play distribution.

## Key maintenance

See [Android signing documentation](https://developer.android.com/studio/publish/app-signing) and [GitHub Actions secrets](https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions) for platform details. For additional operational protection, restrict main branch write access; consider migrating signing secrets into a protected release environment with required approvers before adding collaborators. The release secret values are not exposed to pull-request jobs.

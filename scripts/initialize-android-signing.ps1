# Salary Anatomy: create/reuse a permanent key, store encrypted Actions secrets.
# Run locally as the repository owner, not in a cloud runner.
[CmdletBinding()]
param(
    [string]$KeyDirectory = (Join-Path $env:LOCALAPPDATA 'SalaryAnatomySigning'),
    [switch]$Publish
)
$ErrorActionPreference = 'Stop'
$repo = 'jeffthomasiii/salary-anatomy'
$alias = 'salary-anatomy'
$gh = (Get-Command gh -ErrorAction Stop).Source
$keytool = (Get-Command keytool -ErrorAction Stop).Source
$keystore = Join-Path $KeyDirectory 'salary-anatomy-release.p12'

function Reveal-SecureString([Security.SecureString]$value) {
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($value)
    try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}
function Set-GitHubSecret([string]$name, [string]$value) {
    # Write exact contents to stdin; never pass credentials in command arguments.
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $gh
    $psi.Arguments = "secret set $name --repo $repo"
    $psi.UseShellExecute = $false
    $psi.RedirectStandardInput = $true
    $process = [System.Diagnostics.Process]::Start($psi)
    try {
        $process.StandardInput.Write($value)
        $process.StandardInput.Close()
        $process.WaitForExit()
        if ($process.ExitCode -ne 0) { throw "Could not set secret $name. Re-run with the same keystore after fixing GitHub access." }
    } finally { $process.Dispose() }
}
& $gh auth status --hostname github.com
if ($LASTEXITCODE -ne 0) { throw 'Sign in first: gh auth login --hostname github.com --web' }
$existingJson = & $gh secret list --repo $repo --json name
if ($LASTEXITCODE -ne 0) { throw 'Unable to inspect repository secret names. Confirm you have repository admin access.' }
$existing = @($existingJson | ConvertFrom-Json)
$names = @($existing | ForEach-Object { $_.name })
$secretNames = @('ANDROID_KEYSTORE_BASE64','ANDROID_KEYSTORE_PASSWORD','ANDROID_SIGNING_CERT_SHA256')
$existingCert = & $gh variable list --repo $repo --json name,value
if ($LASTEXITCODE -ne 0) { throw 'Could not inspect the signing certificate identity.' }
$pin = @($existingCert | ConvertFrom-Json | Where-Object { $_.name -eq 'ANDROID_RELEASE_CERT_SHA256' })

if (!(Test-Path -LiteralPath $keystore) -and (@($names | Where-Object { $_ -in $secretNames }).Count -gt 0 -or $pin.Count -gt 0)) {
    throw 'Signing secrets already exist, but this local keystore is missing. Restore the original keystore. Never create a replacement key.'
}
New-Item -ItemType Directory -Force -Path $KeyDirectory | Out-Null
$newKey = !(Test-Path -LiteralPath $keystore)
if ($newKey) {
    Write-Host 'Creating a permanent release key. Use a strong, unique password and save it in your password manager.'
} else {
    Write-Host 'Reusing the existing release keystore. Enter its original password.'
}
$secure = Read-Host 'Keystore password' -AsSecureString
$password = Reveal-SecureString $secure
$certificate = Join-Path $KeyDirectory 'salary-anatomy-release-cert.der'
try {
    if ($newKey) {
        if ($password.Length -lt 12) { throw 'Use a password of at least 12 characters.' }
        $confirm = Reveal-SecureString (Read-Host 'Confirm keystore password' -AsSecureString)
        if ($password -cne $confirm) { throw 'Passwords do not match.' }
        $confirm = $null
    }
    $env:SALARY_KEYSTORE_PASSWORD = $password
    if ($newKey) {
        & $keytool -genkeypair -keystore $keystore -storetype PKCS12 -alias $alias -keyalg RSA -keysize 3072 -validity 18250 -dname 'CN=Salary Anatomy, O=Jeff Thomas III, C=US' -storepass:env SALARY_KEYSTORE_PASSWORD -keypass:env SALARY_KEYSTORE_PASSWORD
        if ($LASTEXITCODE -ne 0) { throw 'Key generation failed. Inspect the existing file before retrying.' }
    }
    & $keytool -exportcert -keystore $keystore -storetype PKCS12 -alias $alias -storepass:env SALARY_KEYSTORE_PASSWORD -file $certificate
    if ($LASTEXITCODE -ne 0) { throw 'Could not read the original signing certificate. Check the password and alias.' }
    $fingerprint = (Get-FileHash -LiteralPath $certificate -Algorithm SHA256).Hash.ToLowerInvariant()
    # Prevent accidentally rotating a previously established identity: compare public pinned digest if available.
    if ($pin.Count -gt 0 -and $pin[0].value.ToLowerInvariant() -ne $fingerprint) { throw 'This certificate differs from the pinned release identity. Restore the original keystore.' }
    $encoded = [Convert]::ToBase64String([IO.File]::ReadAllBytes($keystore))
    Set-GitHubSecret 'ANDROID_KEYSTORE_BASE64' $encoded
    Set-GitHubSecret 'ANDROID_KEYSTORE_PASSWORD' $password
    Set-GitHubSecret 'ANDROID_SIGNING_CERT_SHA256' $fingerprint
    if ($pin.Count -eq 0) {
        & $gh variable set ANDROID_RELEASE_CERT_SHA256 --repo $repo --body $fingerprint
        if ($LASTEXITCODE -ne 0) { throw 'Could not pin the public certificate digest. Re-run with the original key.' }
    }
    Write-Host "Release certificate SHA-256: $fingerprint"
    Write-Host "Keep this encrypted keystore backed up outside GitHub: $keystore"
} finally {
    Remove-Item Env:SALARY_KEYSTORE_PASSWORD -ErrorAction SilentlyContinue
    $password = $null
    $encoded = $null
    $secure.Dispose()
}
if ($Publish) {
    Write-Host 'Dispatching the approved main-branch release workflow.'
    & $gh workflow run mobile-build.yml --repo $repo --ref main -f release_mode=publish
    if ($LASTEXITCODE -ne 0) { throw 'Release workflow could not be started. Start it from the Actions tab instead.' }
} else {
    Write-Host 'Signing setup complete. Run the Mobile PWA and Android QA workflow on main with release_mode=signed-test (test APK) or publish (public release).'
}

# Uses existing Node/npm; installs pg into a temporary directory, never the application.
$ErrorActionPreference = 'Stop'
$hostName = (Read-Host 'Paste only the Session pooler hostname from the STAGING Connect panel').Trim()
if ($hostName -notmatch '^[a-z0-9.-]+\.pooler\.supabase\.com$') {
    throw 'Expected the actual Supabase session pooler hostname, not a URL or placeholder.'
}
$depDir = Join-Path $env:TEMP 'zustudy-knockout-benchmark-deps'
New-Item -ItemType Directory -Path $depDir -Force | Out-Null
npm install --prefix $depDir --no-save --no-package-lock --ignore-scripts pg@8
if ($LASTEXITCODE -ne 0) { throw 'Unable to install isolated pg driver' }
$names = @('ZUSTUDY_BENCH_HOST','ZUSTUDY_BENCH_PASSWORD','ZUSTUDY_BENCH_DEPS')
$previous = @{}
foreach ($name in $names) { $previous[$name] = [Environment]::GetEnvironmentVariable($name,'Process') }
$password = Read-Host 'Staging database password (not an API key)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
try {
    $env:ZUSTUDY_BENCH_HOST = $hostName
    $env:ZUSTUDY_BENCH_DEPS = $depDir
    $env:ZUSTUDY_BENCH_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
    node (Join-Path $PSScriptRoot 'benchmark-knockout-staging.mjs')
    if ($LASTEXITCODE -ne 0) { throw 'Benchmark failed; see error above' }
}
finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    foreach ($name in $names) { [Environment]::SetEnvironmentVariable($name,$previous[$name],'Process') }
    $password.Dispose()
}

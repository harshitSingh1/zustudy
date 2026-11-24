# Staging only. Requires PostgreSQL client utilities (psql and pgbench) on PATH.
param(
    [Parameter(Mandatory=$true)][string]$DbHost,
    [Parameter(Mandatory=$true)][string]$DbUser,
    [int]$DbPort=5432
)
$ErrorActionPreference = 'Stop'
$ref = 'imbswjnmzfvdpspaxsnb'
$direct = $DbHost -eq "db.$ref.supabase.co" -and $DbUser -eq 'postgres'
$pooler = $DbHost -match '^[a-z0-9.-]+\.pooler\.supabase\.com$' -and $DbUser -eq "postgres.$ref"
if ((!$direct -and !$pooler) -or $DbPort -ne 5432) {
    throw 'Use the staging project direct connection or session pooler on port 5432 only.'
}
Get-Command psql,pgbench -ErrorAction Stop | Out-Null
$sql = Join-Path $PSScriptRoot '..\supabase\tests\dynamic_knockout_v3_pgbench.sql'
if (!(Test-Path $sql)) { throw 'Benchmark SQL missing' }
$envNames = @('PGPASSWORD','PGSSLMODE','PGCONNECT_TIMEOUT','PGHOSTADDR','PGOPTIONS','PGSERVICE')
$old = @{}
foreach ($name in $envNames) { $old[$name] = [Environment]::GetEnvironmentVariable($name,'Process') }
$password = Read-Host 'Staging database password (not an API key)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
try {
    $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
    $env:PGSSLMODE = 'require'
    $env:PGCONNECT_TIMEOUT = '10'
    Remove-Item Env:PGHOSTADDR,Env:PGOPTIONS,Env:PGSERVICE -ErrorAction SilentlyContinue
    $check = & psql -X -w -h $DbHost -p $DbPort -U $DbUser -d postgres -v ON_ERROR_STOP=1 -At -c "SELECT EXISTS (SELECT 1 FROM supabase_migrations.schema_migrations WHERE version='20261124000015') AND to_regprocedure('public._knockout_v3_build_seeded_set(text,integer,text[])') IS NOT NULL;"
    if ($LASTEXITCODE -ne 0 -or "$check".Trim() -ne 't') { throw 'Staging migration verification failed' }
    foreach ($clients in @(1,5,10)) {
        Write-Host "=== $clients concurrent clients / 15 seconds ===" -ForegroundColor Cyan
        $workers = [Math]::Min($clients,4)
        & pgbench -n -h $DbHost -p $DbPort -U $DbUser -d postgres -c $clients -j $workers -T 15 -P 5 -r -f $sql
        if ($LASTEXITCODE -ne 0) { throw "Benchmark failed with $clients clients" }
    }
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    foreach ($name in $envNames) { [Environment]::SetEnvironmentVariable($name,$old[$name],'Process') }
    $password.Dispose()
}

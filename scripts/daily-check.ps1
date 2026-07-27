# md2json daily monitoring snapshot
#
# Usage:
#   $env:RAPIDAPI_PROXY_SECRET = "<paste your proxy secret here>"
#   .\scripts\daily-check.ps1
#
# Output:
#   - Console: a one-line status summary
#   - File:    logs/daily-<yyyy-MM-dd>.json with full metrics
#
# Safe to run multiple times a day. Each run overwrites that day's file.
# Requires: $env:RAPIDAPI_PROXY_SECRET to be set (never committed to the repo).

param(
  [string]$BaseUrl = "https://md2json-prod.md2json-dev.workers.dev"
)

$ErrorActionPreference = "Stop"

if (-not $env:RAPIDAPI_PROXY_SECRET) {
  Write-Error "Set `$env:RAPIDAPI_PROXY_SECRET first. Never write it to a file."
  exit 1
}

$today = (Get-Date).ToString("yyyy-MM-dd")
$projectRoot = Split-Path -Parent $PSScriptRoot
$logDir = Join-Path $projectRoot "logs"
if (-not (Test-Path $logDir)) {
  New-Item -ItemType Directory -Path $logDir -Force | Out-Null
}
$logFile = Join-Path $logDir "daily-$today.json"

$snapshot = [ordered]@{
  date      = $today
  timestamp = (Get-Date -Format "o")
  base_url  = $BaseUrl
  checks    = [ordered]@{
    healthz      = $null
    parse_demo   = $null
    unauth_block = $null
  }
}

# 1. Healthz (public, no auth)
try {
  $t0 = Get-Date
  $h = Invoke-WebRequest -Uri "$BaseUrl/healthz" -UseBasicParsing -TimeoutSec 10
  $elapsed = ((Get-Date) - $t0).TotalMilliseconds
  $snapshot.checks.healthz = [ordered]@{
    status     = $h.StatusCode
    ok         = ($h.StatusCode -eq 200)
    body       = $h.Content
    latency_ms = [Math]::Round($elapsed, 1)
  }
} catch {
  $snapshot.checks.healthz = [ordered]@{
    status = 0
    ok     = $false
    error  = $_.Exception.Message
  }
}

# 2. /v1/parse with the correct proxy secret (should be 200)
$sampleMd = "---`ntitle: Daily Probe`nstatus: running`n---`n`n# Daily Probe`n`n- [x] alive`n- [ ] scale`n"
try {
  $t0 = Get-Date
  $p = Invoke-WebRequest -Uri "$BaseUrl/v1/parse" -Method POST -Headers @{ "X-RapidAPI-Proxy-Secret" = $env:RAPIDAPI_PROXY_SECRET } -Body $sampleMd -ContentType "text/markdown" -UseBasicParsing -TimeoutSec 10
  $elapsed = ((Get-Date) - $t0).TotalMilliseconds
  $json = $p.Content | ConvertFrom-Json
  $snapshot.checks.parse_demo = [ordered]@{
    status      = $p.StatusCode
    ok          = ($p.StatusCode -eq 200 -and $json.success -eq $true)
    success     = $json.success
    title       = $json.data.title
    sections_n  = @($json.data.sections).Count
    lists_n     = @($json.data.lists).Count
    tasklists_n = @($json.data.tasklists).Count
    latency_ms  = [Math]::Round($elapsed, 1)
  }
} catch {
  $snapshot.checks.parse_demo = [ordered]@{
    status = 0
    ok     = $false
    error  = $_.Exception.Message
  }
}

# 3. /v1/parse WITHOUT the secret (should be 401 in production)
try {
  $u = Invoke-WebRequest -Uri "$BaseUrl/v1/parse" -Method POST -Body "no auth" -ContentType "text/markdown" -UseBasicParsing -TimeoutSec 10
  $code = [int]$u.StatusCode
  $snapshot.checks.unauth_block = [ordered]@{
    status       = $code
    ok           = $false
    expected_401 = $false
    note         = "Expected 401 but got $code - auth NOT closed in production"
  }
} catch {
  $code = [int]$_.Exception.Response.StatusCode
  $snapshot.checks.unauth_block = [ordered]@{
    status       = $code
    ok           = ($code -eq 401)
    expected_401 = ($code -eq 401)
  }
}

# Emit JSON to disk
$snapshot | ConvertTo-Json -Depth 6 | Out-File -FilePath $logFile -Encoding utf8

# One-line console summary
$hOk   = if ($snapshot.checks.healthz.ok)     { "OK"   } else { "FAIL" }
$pOk   = if ($snapshot.checks.parse_demo.ok)   { "OK"   } else { "FAIL" }
$uOk   = if ($snapshot.checks.unauth_block.ok) { "OK"   } else { "FAIL" }
$hLat  = if ($snapshot.checks.healthz.latency_ms)    { $snapshot.checks.healthz.latency_ms    } else { "n/a" }
$pLat  = if ($snapshot.checks.parse_demo.latency_ms) { $snapshot.checks.parse_demo.latency_ms } else { "n/a" }
$pTitle = if ($snapshot.checks.parse_demo.title)     { $snapshot.checks.parse_demo.title       } else { "n/a" }
$summary = "[{0}] healthz={1} ({4}ms) parse={2} ({5}ms, title={6}) auth401={3}  ->  {7}" -f $today, $hOk, $pOk, $uOk, $hLat, $pLat, $pTitle, $logFile
Write-Host $summary

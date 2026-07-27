# md2json Day 14 decision pack - collected metrics collector
#
# Run on Day 14 (or any day you want a rolling summary).
#
# Usage:
#   .\scripts\day14-report.ps1
#
# Reads logs/daily-*.json files, computes the picture, prints a one-screen
# summary suitable for the go/no-go decision per research.md Phase 5.

$ErrorActionPreference = "SilentlyContinue"

$logDir = Join-Path (Split-Path -Parent $PSScriptRoot) "logs"
$files  = Get-ChildItem -Path $logDir -Filter "daily-*.json" -ErrorAction SilentlyContinue | Sort-Object Name

if (-not $files -or $files.Count -eq 0) {
  Write-Host "No logs/daily-*.json files found yet. Run scripts\daily-check.ps1 first."
  exit 0
}

$days = @()
foreach ($f in $files) {
  try {
    $days += (Get-Content -Raw -LiteralPath $f.FullName | ConvertFrom-Json)
  } catch {
    Write-Warning "Could not parse $($f.Name): $($_.Exception.Message)"
  }
}

Write-Host ""
Write-Host "================ md2json - $($days.Count) day(s) of collected snapshots ================"
Write-Host ""

# Latency trend
$hLatencies = @($days | Where-Object { $_.checks.healthz.latency_ms }      | ForEach-Object { $_.checks.healthz.latency_ms })
$pLatencies = @($days | Where-Object { $_.checks.parse_demo.latency_ms }   | ForEach-Object { $_.checks.parse_demo.latency_ms })

if ($hLatencies.Count -gt 0) {
  $hMax = ($hLatencies | Measure-Object -Maximum).Maximum
  $hMin = ($hLatencies | Measure-Object -Minimum).Minimum
  $hAvg = ($hLatencies | Measure-Object -Average).Average
  Write-Host ("healthz latency (ms):   min={0}  avg={1}  max={2}" -f [Math]::Round($hMin,1), [Math]::Round($hAvg,1), [Math]::Round($hMax,1))
}
if ($pLatencies.Count -gt 0) {
  $pMax = ($pLatencies | Measure-Object -Maximum).Maximum
  $pMin = ($pLatencies | Measure-Object -Minimum).Minimum
  $pAvg = ($pLatencies | Measure-Object -Average).Average
  Write-Host ("parse latency (ms):      min={0}  avg={1}  max={2}" -f [Math]::Round($pMin,1), [Math]::Round($pAvg,1), [Math]::Round($pMax,1))
}

# Failure counts
$hFail = @($days | Where-Object { -not $_.checks.healthz.ok }).Count
$pFail = @($days | Where-Object { -not $_.checks.parse_demo.ok }).Count
$uFail = @($days | Where-Object { -not $_.checks.unauth_block.ok }).Count
Write-Host ""
Write-Host ("Failures:                healthz={0}  parse={1}  auth401={2}  (out of {3} days)" -f $hFail, $pFail, $uFail, $days.Count)

# Daily notes preview
$notesFile = Join-Path $logDir "daily-notes.md"
Write-Host ""
if (Test-Path $notesFile) {
  Write-Host "Daily notes excerpt (last 20 lines):"
  Get-Content $notesFile -Tail 20 | ForEach-Object { Write-Host "  $_" }
} else {
  Write-Host "Daily notes (logs/daily-notes.md): not yet created. Use it to capture indoor-context."
}

Write-Host ""
Write-Host "================ Decision gate ================"
Write-Host "Open https://rapidapi.com/bodormiki09/api/md2json and read the SUBSCRIBERS count."
Write-Host ""
Write-Host "  >= 5 subscribers  ->  CONTINUE. Plan v1.1: full mdast AST tier-gating + custom schemas."
Write-Host "    2 - 4           ->  ITERATE. Tighten listing copy, post on r/automation + HN Show HN; re-measure 14 days."
Write-Host "    0 - 1           ->  PIVOT or sunset. Document negative result in research.md; pick next niche."
Write-Host ""
Write-Host "Cross-check with: p95 latency <150ms? error rate <1%? KV /notify writes"
Write-Host "working? If all technical metrics are green AND subscribers <2, the channel"
Write-Host "(RapidAPI discovery + landing + GitHub README) is the bottleneck, not the product."
Write-Host ""

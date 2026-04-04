[CmdletBinding()]
param(
  [string]$ProjectRoot
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
  if ($PSScriptRoot) {
    $ProjectRoot = Split-Path -Parent $PSScriptRoot
  } else {
    $ProjectRoot = (Get-Location).Path
  }
}

function Add-CheckResult {
  param(
    [bool]$Passed,
    [string]$Name,
    [string]$Detail
  )

  [PSCustomObject]@{
    Passed = $Passed
    Name = $Name
    Detail = $Detail
  }
}

$results = New-Object System.Collections.Generic.List[object]

$indexPath = Join-Path $ProjectRoot "index.html"
if (-not (Test-Path -LiteralPath $indexPath)) {
  Write-Error "Cannot find index.html at $indexPath"
}

$indexContent = Get-Content -LiteralPath $indexPath -Raw -Encoding UTF8

# 1) Static asset existence checks
$requiredFiles = @(
  "assets/css/main.css",
  "assets/js/site-config.js",
  "assets/js/site-ui.js",
  "assets/js/app.js",
  "lib/sm-crypto.js",
  "lib/crypto-js.min.js"
)

foreach ($relativePath in $requiredFiles) {
  $fullPath = Join-Path $ProjectRoot $relativePath
  $exists = Test-Path -LiteralPath $fullPath
  $detail = if ($exists) { "Found $relativePath" } else { "Missing $relativePath" }
  $results.Add((Add-CheckResult -Passed:$exists -Name:"Asset exists: $relativePath" -Detail:$detail))
}

# 2) Core DOM presence checks
$requiredDomSnippets = @(
  'id="page-loader"',
  'class="cards-grid"',
  'class="theme-selector theme-selector-inline"',
  'id="tool-input"',
  'id="tool-key"',
  'id="tool-output"',
  'id="card-quote-text"',
  'id="card-quote-author"',
  'class="maintenance-dialog"',
  'class="app-snackbar"'
)

foreach ($snippet in $requiredDomSnippets) {
  $present = $indexContent.Contains($snippet)
  $detail = if ($present) { "Found $snippet" } else { "Missing $snippet" }
  $results.Add((Add-CheckResult -Passed:$present -Name:"DOM marker: $snippet" -Detail:$detail))
}

# 3) Regression guard: no inline style/onclick left
$hasInlineStyle = $indexContent -match 'style\s*='
$hasInlineOnClick = $indexContent -match 'onclick\s*='

$results.Add((Add-CheckResult -Passed:(-not $hasInlineStyle) -Name:"No inline style attributes" -Detail:$(if ($hasInlineStyle) { "Found style= in index.html" } else { "OK" })))
$results.Add((Add-CheckResult -Passed:(-not $hasInlineOnClick) -Name:"No inline onclick handlers" -Detail:$(if ($hasInlineOnClick) { "Found onclick= in index.html" } else { "OK" })))

# 4) Script loading order check (config -> ui -> app)
$scriptOrderPattern = '(?s)<script\s+defer\s+src="assets/js/site-config\.js"></script>\s*<script\s+defer\s+src="assets/js/site-ui\.js"></script>\s*<script\s+defer\s+src="assets/js/app\.js"></script>'
$scriptOrderValid = [regex]::IsMatch($indexContent, $scriptOrderPattern)
$results.Add((Add-CheckResult -Passed:$scriptOrderValid -Name:"Script order: config -> ui -> app" -Detail:$(if ($scriptOrderValid) { "Order is correct" } else { "Order mismatch" })))

# 5) JS feature marker checks
$appJsPath = Join-Path $ProjectRoot "assets/js/app.js"
if (Test-Path -LiteralPath $appJsPath) {
  $appJs = Get-Content -LiteralPath $appJsPath -Raw -Encoding UTF8
  $requiredAppMarkers = @(
    'window.SiteConfig',
    'window.SiteUI?.showSnackbar',
    'window.SiteUI?.bindCommonActions?.()',
    'function initMasonry()',
    'function scheduleMasonry()'
  )

  foreach ($marker in $requiredAppMarkers) {
    $present = $appJs.Contains($marker)
    $results.Add((Add-CheckResult -Passed:$present -Name:"app.js marker: $marker" -Detail:$(if ($present) { "Found" } else { "Missing" })))
  }
}

# Summary
$failed = @($results | Where-Object { -not $_.Passed })

Write-Host "=== Smoke Check Report ===" -ForegroundColor Cyan
foreach ($result in $results) {
  $status = if ($result.Passed) { "PASS" } else { "FAIL" }
  $color = if ($result.Passed) { "Green" } else { "Red" }
  Write-Host ("[{0}] {1}" -f $status, $result.Name) -ForegroundColor $color
  if (-not $result.Passed) {
    Write-Host ("       {0}" -f $result.Detail) -ForegroundColor DarkRed
  }
}

if ($failed.Count -gt 0) {
  Write-Host "";
  Write-Host ("Smoke check failed: {0} issue(s) found." -f $failed.Count) -ForegroundColor Red
  exit 1
}

Write-Host "";
Write-Host "Smoke check passed." -ForegroundColor Green
exit 0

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
  "assets/js/tools.js",
  "assets/mark.svg",
  "assets/desk.svg",
  "tools.html",
  "mdui/mdui.global.js",
  "mdui/mdui.css",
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
  'id="posts"',
  'id="about"',
  'id="project"',
  'id="palette"',
  'id="tools"',
  'id="tool-frame"',
  '<mdui-top-app-bar scroll-behavior="elevate">',
  'href="tools.html"',
  'id="card-quote-text"',
  'id="card-quote-author"',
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

$inlineTool = $indexContent -match '(?s)id="project".*?id="tools".*?id="tool-frame".*?</main>.*?<footer>' -and $indexContent -notmatch 'id="(open-tools|tool-dialog)"'
$results.Add((Add-CheckResult $inlineTool "Inline tool below projects" "Check tool placement"))
$toolsContent = Get-Content (Join-Path $ProjectRoot "tools.html") -Raw -Encoding UTF8
foreach ($id in @("tool-input", "tool-key", "tool-output", "tool-mode", "algorithm", "run-tool", "clear-tool", "copy-result")) {
  $present = $toolsContent.Contains(('id="{0}"' -f $id))
  $results.Add((Add-CheckResult $present "Tool: $id" "Missing $id"))
}
foreach ($page in @($toolsContent, $indexContent)) {
  $json = [regex]::Match($page, '(?s)<script type="application/ld\+json">(.+?)</script>').Groups[1].Value
  $schema = $json | ConvertFrom-Json
  $seo = ($schema.'@type' -in @('ProfilePage','WebApplication')) -and ($page -match '<meta name="description" content="[^"]+"') -and ([regex]::Matches($page, '<h1>').Count -eq 1)
  $results.Add((Add-CheckResult $seo "Page metadata and JSON-LD" "Check title hierarchy, description and structured data"))
  $ordered = $page -match '(?s)mdui\.global\.js.*site-config\.js.*site-ui\.js.*(app|tools)\.js'
  $results.Add((Add-CheckResult $ordered "Script order" "Wrong loading order"))
  $clean = $page -notmatch 'forum\.cohelper|page-loader|maintenance-dialog'
  $results.Add((Add-CheckResult $clean "No retired components" "Found retired component"))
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

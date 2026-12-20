param([string]$Output = (Join-Path $PSScriptRoot '../wordpress/ecomter-material.zip'))
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression
$root = Split-Path $PSScriptRoot
$theme = 'ecomter-material'
$templates = Join-Path $root "wordpress/$theme"
$stream = [IO.File]::Open($Output, 'Create', 'Write')
$archive = [IO.Compression.ZipArchive]::new($stream, 'Create')
try {
    Get-ChildItem $templates -File | ForEach-Object {
        [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $_.FullName, "$theme/$($_.Name)")
    }
    foreach ($asset in @('assets', 'lib', 'mdui/mdui.css', 'mdui/mdui.global.js', 'mdui/LICENSE', 'tools.html')) {
        Get-ChildItem -LiteralPath (Join-Path $root $asset) -Recurse -File | ForEach-Object {
            $relative = $_.FullName.Substring($root.Length + 1).Replace('\','/')
            if ($relative -eq 'tools.html') {
                $writer = [IO.StreamWriter]::new($archive.CreateEntry("$theme/tools.html").Open())
                try {
                    $writer.Write([IO.File]::ReadAllText($_.FullName).Replace('<head>', '<head><meta name="robots" content="noindex,follow">').Replace('href="./"', 'href="../../../"'))
                } finally { $writer.Dispose() }
            } else {
                [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $_.FullName, "$theme/$relative")
            }
        }
    }
} finally {
    $archive.Dispose()
    $stream.Dispose()
}
Write-Output $Output

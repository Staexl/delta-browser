# Writes out\Delta\args.gn (only when its content differs) and runs gn gen.
# Used by the source sync and by every later stage after the tree is restored.
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'common.ps1')

$gn = Join-Path $script:Src 'buildtools\win\gn.exe'
if (-not (Test-Path $gn)) { throw "gn.exe not found at $gn" }

New-Item -ItemType Directory -Force $script:Out | Out-Null
$want = ([IO.File]::ReadAllText((Join-Path $PSScriptRoot 'args.gn'))).Replace("`r`n", "`n")
$argsPath = Join-Path $script:Out 'args.gn'
$have = $null
if (Test-Path $argsPath) { $have = [IO.File]::ReadAllText($argsPath) }
if ($have -ne $want) {
    Write-Host 'Writing out\Delta\args.gn'
    [IO.File]::WriteAllText($argsPath, $want, $script:Utf8NoBom)
} else {
    Write-Host 'out\Delta\args.gn is unchanged; leaving it untouched.'
}

$sw = [Diagnostics.Stopwatch]::StartNew()
Push-Location $script:Src
try {
    Invoke-Native $gn @('gen', 'out\Delta')
} finally { Pop-Location }
Write-Host ('gn gen took {0}' -f (Format-Span $sw.Elapsed))
Add-Summary ('- gn gen: {0}' -f (Format-Span $sw.Elapsed))

exit 0

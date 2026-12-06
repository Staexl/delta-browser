# Dry-runs the check targets on the restored tree: ninja must report no work.
param(
    [Parameter(Mandatory = $true)][string]$TargetsFile
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'common.ps1')

$ninja = Join-Path $script:Src 'third_party\ninja\ninja.exe'
if (-not (Test-Path $ninja)) { throw "ninja.exe not found at $ninja" }
$targets = @([IO.File]::ReadAllLines($TargetsFile) | Where-Object { $_.Trim() })
if ($targets.Count -eq 0) { throw 'The targets file is empty' }
Write-Host ("Dry run for {0} target(s)" -f $targets.Count)

$sw = [Diagnostics.Stopwatch]::StartNew()
$text = (& $ninja '-C' $script:Out '-n' @targets 2>&1 | Out-String)
$code = $LASTEXITCODE
Write-Host ('ninja -n took {0}, exit code {1}' -f (Format-Span $sw.Elapsed), $code)
$tail = ($text.TrimEnd() -split "`n" | Select-Object -Last 5) -join "`n"
Write-Host $tail
if ($code -eq 0 -and $text -match 'no work to do') {
    Write-Host 'PASS: ninja reports no work to do after the restore round trip.'
    Add-Summary '- restore check: PASS (ninja: no work to do)'
    exit 0
}

Write-Host '::error::Restore check failed: ninja still wants to rebuild. Explanation follows.'
Add-Summary '- restore check: FAIL (see the explain output in the log)'
$explain = (& $ninja '-C' $script:Out '-n' '-d' 'explain' @targets 2>&1 | Select-Object -First 400 | Out-String)
Write-Host $explain
throw 'ninja is not up to date after unpacking the tree'

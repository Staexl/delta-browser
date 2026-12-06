# Extracts a zip made by pack.ps1 and deletes it afterwards.
param(
    [Parameter(Mandatory = $true)][string]$Zip,
    [Parameter(Mandatory = $true)][string]$Dest
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'common.ps1')

if (-not (Test-Path $Zip)) { throw "Archive not found: $Zip" }
New-Item -ItemType Directory -Force $Dest | Out-Null
$size = (Get-Item $Zip).Length
$sw = [Diagnostics.Stopwatch]::StartNew()
Invoke-Native $script:SevenZ @('x', $Zip, ('-o' + $Dest), '-y', '-mmt=on', '-bsp0')
Remove-Item -Force $Zip
Write-Host ('Unpacked {0} ({1}) into {2} in {3}' -f (Split-Path -Leaf $Zip), (Format-Size $size), $Dest, (Format-Span $sw.Elapsed))
Add-Summary ('- unpack {0} ({1}): {2}' -f (Split-Path -Leaf $Zip), (Format-Size $size), (Format-Span $sw.Elapsed))

exit 0

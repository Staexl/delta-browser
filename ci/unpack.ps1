# Extracts an archive made by pack.ps1 and deletes it afterwards.
param(
    [Parameter(Mandatory = $true)][string]$Archive,
    [Parameter(Mandatory = $true)][string]$Dest
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'common.ps1')

if (-not (Test-Path $Archive)) { throw "Archive not found: $Archive" }
New-Item -ItemType Directory -Force $Dest | Out-Null
$size = (Get-Item $Archive).Length
$sw = [Diagnostics.Stopwatch]::StartNew()
if ([IO.Path]::GetFileName($Archive).EndsWith('.tar.gz', [StringComparison]::OrdinalIgnoreCase)) {
    $tempRoot = Join-Path (Split-Path -Parent $Archive) ('unpack-' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Force $tempRoot | Out-Null
    try {
        Invoke-Native $script:SevenZ @('x', $Archive, ('-o' + $tempRoot), '-y', '-mmt=on', '-bsp0')
        $tar = Join-Path $tempRoot ([IO.Path]::GetFileNameWithoutExtension($Archive))
        if (-not (Test-Path $tar)) { throw "TAR payload not found after extracting $Archive" }
        Invoke-Native $script:SevenZ @('x', $tar, ('-o' + $Dest), '-y', '-mmt=on', '-bsp0', '-snld20')
    } finally {
        Remove-Item -Recurse -Force $tempRoot -ErrorAction SilentlyContinue
    }
} else {
    Invoke-Native $script:SevenZ @('x', $Archive, ('-o' + $Dest), '-y', '-mmt=on', '-bsp0')
}
Remove-Item -Force $Archive
Write-Host ('Unpacked {0} ({1}) into {2} in {3}' -f (Split-Path -Leaf $Archive), (Format-Size $size), $Dest, (Format-Span $sw.Elapsed))
Add-Summary ('- unpack {0} ({1}): {2}' -f (Split-Path -Leaf $Archive), (Format-Size $size), (Format-Span $sw.Elapsed))

exit 0

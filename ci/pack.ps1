# Packs the build tree into a zip that keeps NTFS timestamps (ninja relies on mtimes).
#   -What src : everything under src\ except the top-level out\ directory
#   -What out : the out\Delta directory (includes .ninja_log and .ninja_deps)
param(
    [Parameter(Mandatory = $true)][ValidateSet('src', 'out')][string]$What
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'common.ps1')

New-Item -ItemType Directory -Force $script:Arch | Out-Null
$zip = Join-Path $script:Arch "$What.zip"
if (Test-Path $zip) { Remove-Item -Force $zip }

$common = @('a', '-tzip', '-mx=1', '-mmt=on', '-mtc=on', '-mcu=on', '-bsp0')
$sw = [Diagnostics.Stopwatch]::StartNew()

if ($What -eq 'src') {
    # Explicit top-level list instead of 7z exclude patterns: no ambiguity about
    # which "out" directories are skipped.
    $names = @([IO.Directory]::GetFileSystemEntries($script:Src) |
        ForEach-Object { [IO.Path]::GetFileName($_) } |
        Where-Object { $_ -ne 'out' })
    $list = Join-Path $script:Arch 'src-items.txt'
    [IO.File]::WriteAllLines($list, [string[]]$names, $script:Utf8NoBom)
    Write-Host ("Packing {0} top-level entries of src (out\ excluded)" -f $names.Count)
    Push-Location $script:Src
    try {
        Invoke-Native $script:SevenZ ($common + @('-scsUTF-8', $zip, ('@' + $list)))
    } finally { Pop-Location }
    Remove-Item -Force $list
} else {
    $outParent = Split-Path -Parent $script:Out
    Push-Location $outParent
    try {
        Invoke-Native $script:SevenZ ($common + @($zip, (Split-Path -Leaf $script:Out)))
    } finally { Pop-Location }
}

$size = (Get-Item $zip).Length
Write-Host ('Packed {0}.zip: {1} in {2}' -f $What, (Format-Size $size), (Format-Span $sw.Elapsed))
Add-Summary ('- pack {0}: {1} in {2}' -f $What, (Format-Size $size), (Format-Span $sw.Elapsed))
Add-Summary ('- free space after pack: C: {0}' -f (Format-Size (Get-FreeBytes 'C')))

exit 0

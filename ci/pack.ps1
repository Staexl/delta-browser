# Packs the build tree into archives that preserve timestamps (ninja relies on mtimes).
#   -What src : everything under src\ except the top-level out\ directory
#   -What out : the out\Delta directory (includes .ninja_log and .ninja_deps)
param(
    [Parameter(Mandatory = $true)][ValidateSet('src', 'out')][string]$What
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'common.ps1')

New-Item -ItemType Directory -Force $script:Arch | Out-Null
$sw = [Diagnostics.Stopwatch]::StartNew()

if ($What -eq 'src') {
    $archive = Join-Path $script:Arch 'src.tar.gz'
    $tar = Join-Path $script:Arch 'src.tar'
    foreach ($path in @($archive, $tar)) {
        if (Test-Path $path) { Remove-Item -Force $path }
    }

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
        Invoke-Native $script:SevenZ @('a', '-ttar', '-snl', '-mm=pax', '-mtp=3', '-mmt=on', '-bsp0', '-scsUTF-8', $tar, ('@' + $list))
        Invoke-Native $script:SevenZ @('a', '-tgzip', '-mx=1', '-bsp0', $archive, $tar)
    } finally {
        Pop-Location
        Remove-Item -Force $list -ErrorAction SilentlyContinue
        Remove-Item -Force $tar -ErrorAction SilentlyContinue
    }
} else {
    $archive = Join-Path $script:Arch 'out.zip'
    if (Test-Path $archive) { Remove-Item -Force $archive }

    $common = @('a', '-tzip', '-mx=1', '-mmt=on', '-mtc=on', '-mcu=on', '-bsp0')
    $outParent = Split-Path -Parent $script:Out
    Push-Location $outParent
    try {
        Invoke-Native $script:SevenZ ($common + @($archive, (Split-Path -Leaf $script:Out)))
    } finally { Pop-Location }
}

$size = (Get-Item $archive).Length
Write-Host ('Packed {0}: {1} in {2}' -f (Split-Path -Leaf $archive), (Format-Size $size), (Format-Span $sw.Elapsed))
Add-Summary ('- pack {0}: {1} in {2}' -f (Split-Path -Leaf $archive), (Format-Size $size), (Format-Span $sw.Elapsed))
Add-Summary ('- free space after pack: C: {0}' -f (Format-Size (Get-FreeBytes 'C')))

exit 0

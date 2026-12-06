# Copies the finished installer to a release folder and writes SHA256SUMS.txt.
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'common.ps1')

$version = Get-ChromiumVersion
$installer = Join-Path $script:Out 'mini_installer.exe'
if (-not (Test-Path $installer)) { throw "mini_installer.exe not found in $($script:Out)" }
$size = (Get-Item $installer).Length
if ($size -lt 50MB) { throw ("mini_installer.exe is only {0}: the build looks incomplete" -f (Format-Size $size)) }

$rel = Join-Path $script:Work 'release'
if (Test-Path $rel) { Remove-Item -Recurse -Force $rel }
New-Item -ItemType Directory -Force $rel | Out-Null
$name = "delta_installer_${version}_x64.exe"
Copy-Item $installer (Join-Path $rel $name)
$hash = (Get-FileHash -Algorithm SHA256 (Join-Path $rel $name)).Hash.ToLowerInvariant()
[IO.File]::WriteAllText((Join-Path $rel 'SHA256SUMS.txt'), "$hash  $name`n", $script:Utf8NoBom)
Write-Host "$name  $(Format-Size $size)  sha256 $hash"
Add-Summary '### Installer'
Add-Summary ('- `{0}`: {1}, sha256 `{2}`' -f $name, (Format-Size $size), $hash)
Set-GhOutput 'release_dir' $rel

exit 0

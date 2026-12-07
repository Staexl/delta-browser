# Runner preparation. Runs at the start of every job (each job is a fresh VM).
# Called by .github/actions/prepare after actions/setup-python.
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'common.ps1')

$swAll = [Diagnostics.Stopwatch]::StartNew()
$summary = New-Object System.Collections.Generic.List[string]

# --- job clock ---------------------------------------------------------------
$jobStart = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
Set-GhEnv 'JOB_START' ([string]$jobStart)
Set-GhEnv 'DELTA_WORK' $script:Work

# --- interpreter that has the pip packages (depot_tools also ships python3.bat) ---
$pyLoc = $env:pythonLocation
if (-not $pyLoc) { throw 'pythonLocation is not set: run actions/setup-python first.' }
$pyExe = Join-Path $pyLoc 'python.exe'
if (-not (Test-Path $pyExe)) { throw "python.exe not found at $pyExe" }
Set-GhEnv 'DELTA_PY' $pyExe

# --- long paths and git config -------------------------------------------------
Write-Host '::group::OS and git settings'
Set-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem' -Name 'LongPathsEnabled' -Value 1 -Type DWord
$gitCfg = @(
    @('core.autocrlf', 'false'),
    @('core.filemode', 'false'),
    @('core.preloadindex', 'true'),
    @('core.fscache', 'true'),
    @('core.longpaths', 'true'),
    @('branch.autosetuprebase', 'always'),
    @('user.name', 'Delta CI'),
    @('user.email', 'delta-ci@users.noreply.github.com')
)
foreach ($kv in $gitCfg) {
    Invoke-Native 'git' @('config', '--global', $kv[0], $kv[1])
}
Write-Host '::endgroup::'

# --- Defender --------------------------------------------------------------------
Write-Host '::group::Windows Defender'
try {
    Set-MpPreference -DisableRealtimeMonitoring $true -ErrorAction Stop
    Write-Host 'Defender realtime monitoring disabled.'
    $summary.Add('Defender realtime: disabled')
} catch {
    Write-Host "::warning::Could not disable Defender realtime monitoring: $($_.Exception.Message)"
    $summary.Add('Defender realtime: could not disable')
}
try {
    foreach ($p in @($script:Work, 'C:\ar', 'D:\ar', 'C:\depot_tools')) {
        Add-MpPreference -ExclusionPath $p -ErrorAction Stop
    }
    Write-Host 'Defender exclusions added.'
} catch {
    Write-Host "::warning::Could not add Defender exclusions: $($_.Exception.Message)"
}
Write-Host '::endgroup::'

# --- depot_tools -------------------------------------------------------------------
Write-Host '::group::depot_tools'
$dt = 'C:\depot_tools'
if (-not (Test-Path (Join-Path $dt '.git'))) {
    Invoke-NativeRetry 'git' @('clone', '--depth', '1', 'https://chromium.googlesource.com/chromium/tools/depot_tools.git', $dt)
}
# depot_tools must win over everything else on PATH (added after setup-python).
Add-GhPath $dt
# One bootstrap run (self-update is still on here) fetches the bundled python,
# cipd and vpython. Afterwards updates are switched off for all later steps.
Remove-Item Env:\DEPOT_TOOLS_UPDATE -ErrorAction SilentlyContinue
$env:DEPOT_TOOLS_WIN_TOOLCHAIN = '0'
Invoke-NativeRetry 'cmd' @('/c', 'gclient', '--version') 3 20
Invoke-Native 'cmd' @('/c', 'python3', '--version')
Set-GhEnv 'DEPOT_TOOLS_UPDATE' '0'
Set-GhEnv 'DEPOT_TOOLS_WIN_TOOLCHAIN' '0'
Set-GhEnv 'PYTHONDONTWRITEBYTECODE' '1'
$env:DEPOT_TOOLS_UPDATE = '0'
Write-Host '::endgroup::'

# --- Visual Studio -----------------------------------------------------------------
Write-Host '::group::Visual Studio'
$vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
if (-not (Test-Path $vswhere)) { throw 'vswhere.exe not found' }
$vsPath = (& $vswhere -latest -prerelease -products '*' -property installationPath | Select-Object -First 1)
if ($LASTEXITCODE -ne 0 -or -not $vsPath) { throw 'vswhere did not find a Visual Studio installation' }
$vsVer = (& $vswhere -latest -prerelease -products '*' -property installationVersion | Select-Object -First 1)
if ($LASTEXITCODE -ne 0) { throw 'vswhere failed (installationVersion)' }
$vsMajor = [int]($vsVer.Split('.')[0])
$vsYear = @{ 18 = '2026'; 17 = '2022'; 16 = '2019' }[$vsMajor]
if (-not $vsYear) { throw "Visual Studio major version $vsMajor is not one Chromium 159 accepts" }
Set-GhEnv ('vs' + $vsYear + '_install') $vsPath
Write-Host "Visual Studio $vsVer ($vsYear) at $vsPath"
$msvcRoot = Join-Path $vsPath 'VC\Tools\MSVC'
$toolsets = @(Get-ChildItem $msvcRoot -Directory | Sort-Object Name | ForEach-Object { $_.Name })
$toolset = $toolsets[$toolsets.Count - 1]
$atl = Test-Path (Join-Path $msvcRoot "$toolset\atlmfc\include\atlbase.h")
Write-Host "MSVC toolsets: $($toolsets -join ', '); ATL/MFC present: $atl"
if (-not $atl) { Write-Host '::warning::ATL/MFC headers not found in the newest MSVC toolset' }
if ($vsMajor -lt 18) { Write-Host "::warning::Visual Studio $vsVer is older than the 18.0 the Chromium doc asks for (17 is still accepted by vs_toolchain.py)" }
$summary.Add("Visual Studio: $vsVer ($vsYear), MSVC toolset $toolset, ATL/MFC: $atl")
Write-Host '::endgroup::'

# --- Windows SDK 10.0.28000 + debuggers ----------------------------------------------
Write-Host '::group::Windows SDK'
$kits = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits\10'
$sdkInc = Join-Path $kits 'Include\10.0.28000.0'
$dbg = Join-Path $kits 'Debuggers\x64\dbghelp.dll'
if ((Test-Path $sdkInc) -and (Test-Path $dbg)) {
    Write-Host 'SDK 10.0.28000.0 and the debuggers are already installed.'
} else {
    $swSdk = [Diagnostics.Stopwatch]::StartNew()
    $installer = Join-Path $env:TEMP 'winsdksetup.exe'
    $url = 'https://download.microsoft.com/download/38ab8f6d-3676-4860-ae84-3361308b9d7f/KIT_BUNDLE_WINDOWSSDK_MEDIACREATION/winsdksetup.exe'
    for ($i = 1; $i -le 3; $i++) {
        try { Invoke-WebRequest -Uri $url -OutFile $installer -UseBasicParsing; break }
        catch { if ($i -eq 3) { throw }; Start-Sleep -Seconds 15 }
    }
    $sdkArgs = '/features OptionId.DesktopCPPx64 OptionId.DesktopCPPx86 OptionId.WindowsDesktopDebuggers OptionId.UWPCPP /q /norestart /ceip off'
    $proc = Start-Process -FilePath $installer -ArgumentList $sdkArgs -PassThru -Wait
    if ($proc.ExitCode -ne 0) { throw "winsdksetup.exe failed with exit code $($proc.ExitCode)" }
    if (-not (Test-Path $sdkInc)) { throw 'SDK 10.0.28000.0 Include directory missing after install' }
    if (-not (Test-Path $dbg)) { throw 'Debuggers\x64\dbghelp.dll missing after install (the Debugging Tools feature)' }
    Remove-Item $installer -Force -ErrorAction SilentlyContinue
    Write-Host ("SDK installed in {0}" -f (Format-Span $swSdk.Elapsed))
    $summary.Add(("Windows SDK 10.0.28000.0 installed in {0}" -f (Format-Span $swSdk.Elapsed)))
}
$sdks = @(Get-ChildItem (Join-Path $kits 'Include') -Directory | ForEach-Object { $_.Name })
Write-Host "Installed SDKs: $($sdks -join ', ')"
$summary.Add("Windows SDKs: $($sdks -join ', ')")
Write-Host '::endgroup::'

# --- 7-Zip ---------------------------------------------------------------------------
$sevenCmd = Get-Command '7z' -ErrorAction SilentlyContinue
if ($sevenCmd) { $sevenExe = $sevenCmd.Source }
else {
    $sevenExe = 'C:\Program Files\7-Zip\7z.exe'
    if (-not (Test-Path $sevenExe)) { throw '7-Zip not found on this runner' }
}
Set-GhEnv 'DELTA_7Z' $sevenExe

# --- disk space ------------------------------------------------------------------------
Write-Host '::group::Disk space'
function Get-DiskLine {
    $c = Get-FreeBytes 'C'; $d = Get-FreeBytes 'D'
    $dtxt = 'absent'
    if ($d -ge 0) { $dtxt = Format-Size $d }
    return ('C: free {0}; D: free {1}' -f (Format-Size $c), $dtxt)
}
Write-Host (Get-DiskLine)
# The build tree lives on the work drive (D:, about 147-220 GB free). C: only
# holds the archives and tools, so its clean-up stops at 40 GB free.
$minFreeC = 40GB
if ((Get-FreeBytes 'C') -lt $minFreeC) {
    # Large toolsets that a Chromium build never touches (see docs/CI.md).
    $victims = @(
        'C:\Android',
        'C:\Program Files\Android',
        'C:\Program Files (x86)\Android',
        'C:\Program Files\PostgreSQL',
        'C:\Program Files\MongoDB',
        'C:\Program Files\Microsoft SQL Server',
        'C:\Strawberry',
        'C:\Julia',
        'C:\Rtools45',
        'C:\Rtools44',
        'C:\hostedtoolcache\windows\Java_Adopt_jdk',
        'C:\hostedtoolcache\windows\Java_Temurin-Hotspot_jdk',
        'C:\hostedtoolcache\windows\Java_Zulu_jdk',
        'C:\hostedtoolcache\windows\Java_Microsoft_jdk',
        'C:\hostedtoolcache\windows\go',
        'C:\hostedtoolcache\windows\Ruby',
        'C:\hostedtoolcache\windows\PyPy'
    )
    foreach ($v in $victims) {
        if ((Get-FreeBytes 'C') -ge $minFreeC) { break }
        if (Test-Path $v) {
            $before = Get-FreeBytes 'C'
            Write-Host "Removing $v"
            & cmd /c rd /s /q "$v"
            if ($LASTEXITCODE -ne 0) { Write-Host "::warning::Could not fully remove $v (exit $LASTEXITCODE)" }
            Write-Host ('  freed {0}' -f (Format-Size ((Get-FreeBytes 'C') - $before)))
        }
    }
    Write-Host (Get-DiskLine)
}
$workDrive = $script:Work.Substring(0, 1)
$workFree = Get-FreeBytes $workDrive
if ($workFree -lt 0) { throw "The work drive ${workDrive}: does not exist on this runner" }
if ($workFree -lt 100GB) {
    Write-Host "::warning::${workDrive}: has only $(Format-Size $workFree) free; a full build tree needs about 90 GB."
}

# Archive directory: C: when it has room (keeps archive I/O off the work drive), otherwise D:.
if ((Get-FreeBytes 'C') -ge 30GB) { $archDir = 'C:\ar' } else { $archDir = 'D:\ar' }
New-Item -ItemType Directory -Force $archDir | Out-Null
New-Item -ItemType Directory -Force $script:Work | Out-Null
Set-GhEnv 'DELTA_ARCH' $archDir
Write-Host "Archive directory: $archDir"
$summary.Add("Archive directory: $archDir")
$summary.Add((Get-DiskLine))
Write-Host '::endgroup::'

# --- versions -----------------------------------------------------------------------------
Write-Host '::group::Tool versions'
$gitV = (& git --version)
$pyV = (& $pyExe --version)
$sevenV = ((& $sevenExe | Select-Object -First 2) -join ' ').Trim()
Write-Host $gitV; Write-Host $pyV; Write-Host $sevenV
Write-Host "PowerShell $($PSVersionTable.PSVersion)"
$summary.Add("git: $gitV; python: $pyV; 7-Zip: $sevenV")
Write-Host '::endgroup::'

Add-Summary '### Runner preparation'
foreach ($line in $summary) { Add-Summary ('- ' + $line) }
Add-Summary ('- prepare took {0}' -f (Format-Span $swAll.Elapsed))

exit 0

# Shared helpers for the Delta CI scripts. Dot-source this file:
#   . (Join-Path $PSScriptRoot 'common.ps1')
# Syntax is limited to what Windows PowerShell 5.1 can parse so the scripts can
# be syntax-checked locally; the runners use pwsh 7.

$ErrorActionPreference = 'Stop'

function Get-EnvOr([string]$Name, [string]$Default) {
    $v = [Environment]::GetEnvironmentVariable($Name)
    if ([string]::IsNullOrEmpty($v)) { return $Default }
    return $v
}

$script:Work    = Get-EnvOr 'DELTA_WORK' 'D:\d'
$script:Src     = Join-Path $script:Work 'src'
$script:Out     = Join-Path $script:Src 'out\Delta'
$script:Arch    = Get-EnvOr 'DELTA_ARCH' 'C:\ar'
$script:Py      = Get-EnvOr 'DELTA_PY' 'python'
$script:SevenZ  = Get-EnvOr 'DELTA_7Z' '7z'
$script:RepoRoot = Split-Path -Parent $PSScriptRoot
$script:Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Format-Size([double]$Bytes) {
    if ($Bytes -ge 1GB) { return ('{0:N2} GB' -f ($Bytes / 1GB)) }
    if ($Bytes -ge 1MB) { return ('{0:N1} MB' -f ($Bytes / 1MB)) }
    return ('{0:N0} KB' -f ($Bytes / 1KB))
}

function Format-Span([TimeSpan]$Span) {
    return ('{0:N1} min' -f $Span.TotalMinutes)
}

# Run a native command and fail on a non-zero exit code.
function Invoke-Native([string]$Exe, [string[]]$ArgList) {
    Write-Host ('> ' + $Exe + ' ' + ($ArgList -join ' '))
    & $Exe @ArgList
    if ($LASTEXITCODE -ne 0) {
        throw "Command failed with exit code ${LASTEXITCODE}: $Exe"
    }
}

# Run a native command with retries (network operations).
function Invoke-NativeRetry([string]$Exe, [string[]]$ArgList, [int]$Attempts = 3, [int]$DelaySeconds = 30) {
    for ($i = 1; $i -le $Attempts; $i++) {
        Write-Host ('> [attempt {0}/{1}] {2} {3}' -f $i, $Attempts, $Exe, ($ArgList -join ' '))
        & $Exe @ArgList
        if ($LASTEXITCODE -eq 0) { return }
        Write-Host "::warning::$Exe exited with $LASTEXITCODE (attempt $i of $Attempts)"
        if ($i -lt $Attempts) { Start-Sleep -Seconds $DelaySeconds }
    }
    throw "Command kept failing after $Attempts attempts: $Exe"
}

# Append a line of Markdown to the job summary (no-op outside Actions).
function Add-Summary([string]$Text) {
    $f = $env:GITHUB_STEP_SUMMARY
    if ($f) { [IO.File]::AppendAllText($f, $Text + "`n", $script:Utf8NoBom) }
}

# Export a variable to later steps of the job (and to this process).
function Set-GhEnv([string]$Name, [string]$Value) {
    [Environment]::SetEnvironmentVariable($Name, $Value, 'Process')
    $f = $env:GITHUB_ENV
    if ($f) { [IO.File]::AppendAllText($f, "$Name=$Value`n", $script:Utf8NoBom) }
}

# Prepend a directory to PATH for later steps of the job (and to this process).
function Add-GhPath([string]$Dir) {
    $env:PATH = $Dir + ';' + $env:PATH
    $f = $env:GITHUB_PATH
    if ($f) { [IO.File]::AppendAllText($f, "$Dir`n", $script:Utf8NoBom) }
}

function Set-GhOutput([string]$Name, [string]$Value) {
    $f = $env:GITHUB_OUTPUT
    if ($f) { [IO.File]::AppendAllText($f, "$Name=$Value`n", $script:Utf8NoBom) }
    else { Write-Host "output $Name=$Value" }
}

function Get-FreeBytes([string]$DriveLetter) {
    $d = Get-PSDrive -Name $DriveLetter -PSProvider FileSystem -ErrorAction SilentlyContinue
    if ($null -eq $d) { return -1 }
    return [double]$d.Free
}

function Get-ChromiumVersion {
    $f = Join-Path $script:RepoRoot 'CHROMIUM_VERSION'
    return ([IO.File]::ReadAllText($f)).Trim()
}

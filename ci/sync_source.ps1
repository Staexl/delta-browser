# Stage 1: fetch Chromium, apply Delta branding, run hooks, strip .git, gn gen.
# Run from the repository root (needs branding\apply_branding.py).
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'common.ps1')

$version = Get-ChromiumVersion
$repoUrl = 'https://chromium.googlesource.com/chromium/src.git'
$changedFile = Join-Path $script:Work 'delta-changed-files.txt'
$patchFile = Join-Path $script:Work 'delta-branding.patch'
$timings = New-Object System.Collections.Generic.List[string]

function Measure-Step([string]$Name, [scriptblock]$Body) {
    Write-Host "::group::$Name"
    $sw = [Diagnostics.Stopwatch]::StartNew()
    try { & $Body } finally { Write-Host '::endgroup::' }
    $line = ('| {0} | {1} |' -f $Name, (Format-Span $sw.Elapsed))
    $script:timings.Add($line)
    Write-Host ("[{0}] {1}" -f $Name, (Format-Span $sw.Elapsed))
}

# Delete every .git directory (and gitlink file) below $Root. Does not descend
# into a .git directory it is about to delete.
function Remove-GitMetadata([string]$Root) {
    $stack = New-Object System.Collections.Generic.Stack[string]
    $stack.Push($Root)
    $removed = 0
    while ($stack.Count -gt 0) {
        $dir = $stack.Pop()
        $gitPath = [IO.Path]::Combine($dir, '.git')
        if ([IO.Directory]::Exists($gitPath)) {
            & cmd /c rd /s /q "$gitPath"
            if ($LASTEXITCODE -ne 0) { throw "Could not remove $gitPath (exit $LASTEXITCODE)" }
            $removed++
        } elseif ([IO.File]::Exists($gitPath)) {
            [IO.File]::SetAttributes($gitPath, [IO.FileAttributes]::Normal)
            [IO.File]::Delete($gitPath)
            $removed++
        }
        foreach ($sub in [IO.Directory]::EnumerateDirectories($dir)) {
            $name = [IO.Path]::GetFileName($sub)
            if ($name -eq '.git') { continue }
            $stack.Push($sub)
        }
    }
    return $removed
}

Measure-Step 'Fetch Chromium tag (depth 1)' {
    New-Item -ItemType Directory -Force $script:Work | Out-Null
    if (Test-Path $script:Src) { throw "$($script:Src) already exists" }
    Invoke-Native 'git' @('init', $script:Src)
    Push-Location $script:Src
    try {
        Invoke-Native 'git' @('remote', 'add', 'origin', $repoUrl)
        Invoke-NativeRetry 'git' @('fetch', '--depth', '1', '--no-tags', 'origin', "+refs/tags/${version}:refs/tags/${version}")
        Invoke-Native 'git' @('checkout', '-b', 'delta', "refs/tags/$version")
    } finally { Pop-Location }
}

Measure-Step 'Write .gclient' {
    $gclient = @"
solutions = [
  {
    "name": "src",
    "url": "$repoUrl",
    "managed": False,
    "custom_deps": {},
    "custom_vars": {"checkout_pgo_profiles": False},
  },
]
target_os = ["win"]
"@
    $gclient = $gclient.Replace("`r`n", "`n")
    [IO.File]::WriteAllText((Join-Path $script:Work '.gclient'), $gclient, $script:Utf8NoBom)
}

Measure-Step 'gclient sync --nohooks --no-history' {
    Push-Location $script:Work
    try {
        Invoke-NativeRetry 'cmd' @('/c', 'gclient', 'sync', '--nohooks', '--no-history') 2 60
    } finally { Pop-Location }
}

Measure-Step 'Apply branding and commit' {
    Push-Location $script:RepoRoot
    try {
        Invoke-Native $script:Py @('branding\apply_branding.py', '--src', $script:Src)
    } finally { Pop-Location }
    Push-Location $script:Src
    try {
        Invoke-Native 'git' @('add', '-A')
        Invoke-Native 'git' @('commit', '--allow-empty', '-m', 'Delta branding')
        $names = & git -c core.quotepath=false diff --name-only HEAD~1
        if ($LASTEXITCODE -ne 0) { throw 'git diff --name-only failed' }
        $names = @($names | Where-Object { $_ })
        [IO.File]::WriteAllLines($changedFile, [string[]]$names, $script:Utf8NoBom)
        $patchDir = Join-Path $script:Work 'patch-out'
        Invoke-Native 'git' @('format-patch', '-1', '--output-directory', $patchDir)
        $made = Get-ChildItem $patchDir -Filter '*.patch' | Select-Object -First 1
        Move-Item -Force $made.FullName $patchFile
        Remove-Item -Recurse -Force $patchDir
        Write-Host ("Branding changed {0} file(s); patch is {1}" -f $names.Count, (Format-Size (Get-Item $patchFile).Length))
        if ($names.Count -eq 0) { throw 'apply_branding.py changed nothing in the source tree' }
    } finally { Pop-Location }
}

Measure-Step 'gclient runhooks' {
    Push-Location $script:Work
    try {
        Invoke-NativeRetry 'cmd' @('/c', 'gclient', 'runhooks') 2 60
    } finally { Pop-Location }
}

Measure-Step 'Delete all .git directories' {
    $n = Remove-GitMetadata $script:Src
    Write-Host "Removed $n .git entries."
}

Measure-Step 'gn gen' {
    & (Join-Path $PSScriptRoot 'gn_gen.ps1')
}

Add-Summary '### Source sync timings'
Add-Summary '| Step | Time |'
Add-Summary '| --- | --- |'
foreach ($t in $timings) { Add-Summary $t }
Add-Summary ('Free space now: C: {0}' -f (Format-Size (Get-FreeBytes 'C')))

exit 0

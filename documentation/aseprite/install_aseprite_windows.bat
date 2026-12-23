@echo off
rem Aseprite Windows installer
rem Run this file and approve the administrator prompt.
rem If Windows blocks the locally built executable, follow the on-screen
rem Smart App Control instructions, then press Enter to retry verification.
rem Turning off Smart App Control reduces protection across Windows.
rem Use --no-pause to skip the final batch-file pause.
setlocal
set "ASEPRITE_INSTALLER_FILE=%~f0"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -Command "$s = Get-Content -Raw -LiteralPath $env:ASEPRITE_INSTALLER_FILE; $parts = $s -split '(?m)^#==POWERSHELL==\r?$', 2; if ($parts.Count -ne 2) { exit 1 }; & ([scriptblock]::Create($parts[1]))"
set "result=%errorlevel%"
if /i not "%~1"=="--no-pause" pause
exit /b %result%
#==POWERSHELL==
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

function Invoke-Checked {
    param([string]$File, [string[]]$Arguments)
    & $File @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$File failed with exit code $LASTEXITCODE." }
}

function Refresh-ToolPath {
    $machine = [Environment]::GetEnvironmentVariable('Path', 'Machine')
    $user = [Environment]::GetEnvironmentVariable('Path', 'User')
    $env:Path = "$machine;$user;$env:Path"
}

function Find-Tool([string]$Name) {
    $cmd = Get-Command $Name -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($cmd) { return $cmd.Source }
}

function Download-File([string]$Url, [string]$Destination) {
    Write-Host "Downloading $Url"
    $curl = Find-Tool 'curl.exe'
    if ($curl) {
        Invoke-Checked $curl @('--fail', '--location', '--retry', '3', '--output', $Destination, $Url)
    } else {
        Invoke-WebRequest -UseBasicParsing -Uri $Url -OutFile $Destination
    }
}

function Install-WingetPackage([string]$Id, [bool]$Upgrade = $false) {
    $winget = Find-Tool 'winget.exe'
    if (-not $winget) { throw 'Install Microsoft App Installer (WinGet), then run this script again.' }
    $verb = if ($Upgrade) { 'upgrade' } else { 'install' }
    $arguments = @(
        $verb, '--exact', '--id', $Id, '--source', 'winget', '--silent',
        '--accept-source-agreements', '--accept-package-agreements'
    )
    Invoke-Checked $winget $arguments
    Refresh-ToolPath
}

function Find-VS([bool]$RequireTools) {
    if (-not (Test-Path -LiteralPath $vswhere)) { return $null }
    $argsVS = @('-latest', '-products', '*', '-version', '[17.0,18.0)', '-property', 'installationPath')
    if ($RequireTools) {
        $argsVS += @(
            '-requires',
            'Microsoft.VisualStudio.Component.VC.Tools.x86.x64',
            'Microsoft.VisualStudio.Component.Windows11SDK.26100'
        )
    }
    $result = & $vswhere @argsVS
    if ($LASTEXITCODE -ne 0) { throw 'vswhere failed.' }
    return ($result | Select-Object -First 1)
}

function Add-UserPath([string[]]$Directories) {
    $old = [Environment]::GetEnvironmentVariable('Path', 'User')
    $all = @($Directories) + @($old -split ';')
    $seen = @{}
    $entries = foreach ($entry in $all) {
        if (-not $entry) { continue }
        $entry = $entry.Trim()
        if (-not $entry) { continue }
        $key = $entry.TrimEnd('\')
        if (-not $seen.ContainsKey($key)) { $seen[$key] = $true; $entry }
    }
    [Environment]::SetEnvironmentVariable('Path', ($entries -join ';'), 'User')
    $env:Path = ($Directories -join ';') + ';' + $env:Path
}

function Test-AsepriteExecutable([string]$Exe) {
    $stdout = Join-Path $temp 'aseprite-version.txt'
    $stderr = Join-Path $temp 'aseprite-version-error.txt'
    while ($true) {
        try {
            $process = Start-Process -FilePath $Exe -ArgumentList '--version' `
                -Wait -PassThru -RedirectStandardOutput $stdout -RedirectStandardError $stderr
            break
        } catch {
            $reason = $_.Exception.Message
            if ($reason -notmatch 'Application Control|policy has blocked') {
                throw "Windows could not launch $Exe. $reason"
            }

            Write-Host ''
            Write-Host 'Windows blocked the locally built Aseprite executable.' -ForegroundColor Yellow
            Write-Host 'To continue with this build on a personal PC, open Windows Security and go to'
            Write-Host 'App & browser control > Smart App Control settings > Off.'
            Write-Host 'This reduces protection for the whole PC. On a managed PC, contact your administrator.'
            Write-Host 'An official signed build is also available at https://aseprite.org/buy.'
            try {
                Start-Process 'windowsdefender:'
            } catch {
                Write-Host 'Open Windows Security manually from the Start menu.'
            }
            $answer = Read-Host 'After reviewing the setting, press Enter to retry or type Q to quit'
            if ($answer -eq 'Q') { throw 'Verification cancelled.' }
        }
    }
    if ($process.ExitCode -ne 0) {
        throw "Aseprite version check failed with exit code $($process.ExitCode)."
    }
    $version = Get-Content -LiteralPath $stdout -Raw -ErrorAction SilentlyContinue
    if ($version) { Write-Host $version.Trim() }
}

$temp = $null
try {
    $os = [Environment]::OSVersion.Version
    if ($os.Build -lt 22000 -or -not [Environment]::Is64BitOperatingSystem -or
        $env:PROCESSOR_ARCHITECTURE -eq 'ARM64' -or $env:PROCESSOR_ARCHITEW6432 -eq 'ARM64') {
        throw 'This installer requires Windows 11 x64.'
    }
    $principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
    if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
        Write-Host 'Requesting administrator access...'
        $file = $env:ASEPRITE_INSTALLER_FILE.Replace("'", "''")
        $bootstrap = @(
            '$env:ASEPRITE_ELEVATED = ''1'''
            ('$env:ASEPRITE_INSTALLER_FILE = ''' + $file + '''')
            '$s = Get-Content -Raw -LiteralPath $env:ASEPRITE_INSTALLER_FILE'
            '$p = $s -split ''(?m)^#==POWERSHELL==\r?$'', 2'
            '& ([scriptblock]::Create($p[1]))'
        ) -join '; '
        $encoded = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($bootstrap))
        $arguments = @('-NoLogo', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', $encoded)
        $proc = Start-Process powershell.exe -Verb RunAs -ArgumentList $arguments -Wait -PassThru
        exit $proc.ExitCode
    }

    $root = Join-Path $env:SystemDrive 'aseprite'
    $deps = Join-Path $env:SystemDrive 'deps'
    $build = Join-Path $root 'build'
    $temp = Join-Path $env:TEMP ('aseprite-installer-' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $temp -Force | Out-Null
    $pf = $env:ProgramW6432
    if (-not $pf) { $pf = $env:ProgramFiles }
    $pf86 = ${env:ProgramFiles(x86)}
    $vswhere = Join-Path $pf86 'Microsoft Visual Studio\Installer\vswhere.exe'

    # Prefer an existing official installation when available.
    $officialCandidates = @(
        (Join-Path $pf 'Aseprite\Aseprite.exe'),
        (Join-Path $pf86 'Aseprite\Aseprite.exe'),
        (Join-Path $pf86 'Steam\steamapps\common\Aseprite\Aseprite.exe')
    )
    foreach ($candidate in $officialCandidates) {
        if (-not (Test-Path -LiteralPath $candidate -PathType Leaf)) { continue }
        $signature = Get-AuthenticodeSignature -LiteralPath $candidate
        if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'Igara Studio') {
            continue
        }
        Test-AsepriteExecutable $candidate
        Add-UserPath @((Split-Path $candidate))
        Write-Host "Official Aseprite is ready at $candidate. Open a new terminal to use it."
        exit 0
    }

    Write-Host '[1/6] Checking Git, CMake and Ninja...'
    $env:Path = "$pf\Git\cmd;$pf\CMake\bin;$pf\Ninja;$deps\aseprite-tools;$env:Path"
    $git = Find-Tool 'git.exe'
    if (-not $git) { Install-WingetPackage 'Git.Git'; $git = Find-Tool 'git.exe' }
    if (-not $git) { throw 'Git was installed but git.exe could not be found.' }
    $cmake = Find-Tool 'cmake.exe'
    $oldCmake = $false
    if ($cmake) {
        $versionLine = (& $cmake --version | Select-Object -First 1)
        if ($versionLine -match '(\d+\.\d+\.\d+)') { $oldCmake = [version]$Matches[1] -lt [version]'3.24.0' }
        else { $oldCmake = $true }
    }
    if (-not $cmake -or $oldCmake) {
        Install-WingetPackage 'Kitware.CMake' $oldCmake
        $env:Path = "$pf\CMake\bin;$env:Path"
        $cmake = Find-Tool 'cmake.exe'
    }
    if (-not $cmake) { throw 'CMake could not be found.' }
    $ninja = Find-Tool 'ninja.exe'
    if (-not $ninja) {
        $zip = Join-Path $temp 'ninja.zip'
        $unpack = Join-Path $temp 'ninja'
        Download-File 'https://github.com/ninja-build/ninja/releases/latest/download/ninja-win.zip' $zip
        Expand-Archive -LiteralPath $zip -DestinationPath $unpack
        $tools = Join-Path $deps 'aseprite-tools'
        New-Item -ItemType Directory -Path $tools -Force | Out-Null
        Copy-Item -LiteralPath (Join-Path $unpack 'ninja.exe') -Destination $tools
        $ninja = Join-Path $tools 'ninja.exe'
    }
    Invoke-Checked $git @('--version')
    Invoke-Checked $cmake @('--version')
    Invoke-Checked $ninja @('--version')

    Write-Host '[2/6] Checking Visual Studio 2022 C++ tools and SDK...'
    $vs = Find-VS $true
    if (-not $vs) {
        $existing = Find-VS $false
        $components = @(
            '--add Microsoft.VisualStudio.Workload.NativeDesktop'
            '--includeRecommended'
            '--add Microsoft.VisualStudio.Component.Windows11SDK.26100'
        ) -join ' '
        if ($existing) {
            $setup = Join-Path $pf86 'Microsoft Visual Studio\Installer\setup.exe'
            if (-not (Test-Path -LiteralPath $setup)) { throw 'Visual Studio Installer setup.exe was not found.' }
            $setupArgs = "modify --installPath `"$existing`" --passive --norestart $components"
        } else {
            $setup = Join-Path $temp 'vs_community.exe'
            Download-File 'https://aka.ms/vs/17/release/vs_community.exe' $setup
            $setupArgs = "--installPath `"$pf\Microsoft Visual Studio\2022\Community`" --passive --norestart --wait $components"
        }
        $proc = Start-Process -FilePath $setup -ArgumentList $setupArgs -Wait -PassThru
        if ($proc.ExitCode -in @(3010, 1641)) { throw 'Visual Studio requires a restart. Restart Windows and run this script again.' }
        if ($proc.ExitCode -ne 0) { throw "Visual Studio setup failed with exit code $($proc.ExitCode)." }
        $vs = Find-VS $true
        if (-not $vs) { throw 'Visual Studio 2022 C++ tools and SDK could not be verified.' }
    }
    $devcmd = Join-Path $vs 'Common7\Tools\VsDevCmd.bat'
    if (-not (Test-Path -LiteralPath $devcmd)) { throw 'VsDevCmd.bat was not found.' }
    $envCmd = Join-Path $temp 'load-env.cmd'
    Set-Content -LiteralPath $envCmd -Encoding Default -Value "@echo off`r`ncall `"$devcmd`" -no_logo -arch=x64 -host_arch=x64 >nul`r`nif errorlevel 1 exit /b 1`r`nset"
    Push-Location $temp
    try {
        $lines = & $env:ComSpec /d /c load-env.cmd
        if ($LASTEXITCODE -ne 0) { throw 'Could not initialize the Visual Studio x64 environment.' }
    } finally { Pop-Location }
    foreach ($line in $lines) {
        $idx = $line.IndexOf('=')
        if ($idx -gt 0) { [Environment]::SetEnvironmentVariable($line.Substring(0, $idx), $line.Substring($idx + 1), 'Process') }
    }
    $env:Path = "$(Split-Path $ninja);$(Split-Path $cmake);$(Split-Path $git);$env:Path"
    if (-not (Find-Tool 'cl.exe')) { throw 'The MSVC compiler was not found.' }

    Write-Host '[3/6] Getting Aseprite source and submodules...'
    if (-not (Test-Path -LiteralPath $root)) {
        Invoke-Checked $git @('clone', '--recursive', 'https://github.com/aseprite/aseprite.git', $root)
    } else {
        & $git -C $root rev-parse --is-inside-work-tree | Out-Null
        if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath (Join-Path $root 'CMakeLists.txt'))) {
            throw "$root exists and is not an Aseprite checkout. Move it before retrying."
        }
        Write-Host 'Reusing existing checkout without pulling or resetting it.'
    }
    Invoke-Checked $git @('-C', $root, 'submodule', 'update', '--init', '--recursive')

    Write-Host '[4/6] Getting matching Skia release...'
    $tagFile = Join-Path $root 'laf\misc\skia-tag.txt'
    $tag = (Get-Content -Raw -LiteralPath $tagFile).Trim()
    if ($tag -notmatch '^[a-zA-Z0-9._-]+$') { throw 'Invalid Skia release tag.' }
    $skia = Join-Path $deps "skia-$tag"
    $libDir = Join-Path $skia 'out\Release-x64'
    $lib = Join-Path $libDir 'skia.lib'
    if (-not (Test-Path -LiteralPath $lib)) {
        $zip = Join-Path $temp 'skia.zip'
        $unpack = Join-Path $temp 'skia'
        Download-File "https://github.com/aseprite/skia/releases/download/$tag/Skia-Windows-Release-x64.zip" $zip
        Expand-Archive -LiteralPath $zip -DestinationPath $unpack
        if (-not (Test-Path -LiteralPath (Join-Path $unpack 'out\Release-x64\skia.lib'))) { throw 'Skia archive is missing skia.lib.' }
        New-Item -ItemType Directory -Path $skia -Force | Out-Null
        Get-ChildItem -LiteralPath $unpack -Force | Copy-Item -Destination $skia -Recurse -Force
    }

    Write-Host '[5/6] Configuring and building Aseprite...'
    $cache = Join-Path $build 'CMakeCache.txt'
    if (Test-Path -LiteralPath $cache) {
        if (-not (Select-String -LiteralPath $cache -Pattern '^CMAKE_GENERATOR:INTERNAL=Ninja$' -Quiet)) {
            $build = Join-Path $root 'build-aseprite-installer'
            Write-Host "Using $build to preserve the existing build."
        }
    }
    $configure = @(
        '-S', $root, '-B', $build, '-G', 'Ninja',
        '-DCMAKE_BUILD_TYPE=RelWithDebInfo', '-DLAF_BACKEND=skia',
        "-DSKIA_DIR=$skia", "-DSKIA_LIBRARY_DIR=$libDir",
        "-DSKIA_LIBRARY=$lib", "-DCMAKE_MAKE_PROGRAM=$ninja"
    )
    Invoke-Checked $cmake $configure
    Invoke-Checked $cmake @('--build', $build, '--target', 'aseprite')

    Write-Host '[6/6] Verifying and saving PATH...'
    $bin = Join-Path $build 'bin'
    $exe = Join-Path $bin 'aseprite.exe'
    if (-not (Test-Path -LiteralPath $exe)) { throw "Build finished but $exe was not found." }
    Test-AsepriteExecutable $exe
    Add-UserPath @($bin, (Split-Path $ninja), (Split-Path $git), (Split-Path $cmake))
    Write-Host "Aseprite is ready at $exe"
    Write-Host 'Open a new terminal and run aseprite.'
} catch {
    Write-Host "Installation failed: $($_.Exception.Message)" -ForegroundColor Red
    if ($env:ASEPRITE_ELEVATED -eq '1') { Read-Host 'Press Enter to close this window' | Out-Null }
    exit 1
} finally {
    if ($temp -and (Test-Path -LiteralPath $temp)) {
        Remove-Item -LiteralPath $temp -Recurse -Force -ErrorAction SilentlyContinue
    }
}
exit 0

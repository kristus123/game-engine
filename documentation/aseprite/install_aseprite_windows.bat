@echo off
setlocal EnableExtensions DisableDelayedExpansion
title Install Aseprite for Windows

rem Visual Studio and the C++ toolchain require an elevated install.
fltmc >nul 2>&1
if errorlevel 1 (
	echo Requesting administrator access to install Aseprite build tools...
	powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath $env:ComSpec -ArgumentList '/d /c ""%~f0""' -Verb RunAs"
	if errorlevel 1 (
		echo Could not start the elevated installer. Right-click this file and choose Run as administrator.
		pause
		exit /b 1
	)
	exit /b 0
)

if /i not "%PROCESSOR_ARCHITECTURE%"=="AMD64" if /i not "%PROCESSOR_ARCHITEW6432%"=="AMD64" (
	echo This installer requires 64-bit Windows x64.
	goto :failed
)
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "if ([Environment]::OSVersion.Version.Build -lt 22000) { exit 1 }"
if errorlevel 1 (
	echo Aseprite's supported Windows build environment requires Windows 11 x64.
	goto :failed
)

where.exe winget.exe >nul 2>&1
if errorlevel 1 (
	echo WinGet was not found. Install App Installer from the Microsoft Store, then run this file again.
	goto :failed
)

where.exe curl.exe >nul 2>&1
if errorlevel 1 (
	echo curl.exe was not found. This installer expects Windows 11, which includes curl.exe.
	goto :failed
)

set "ASEPRITE_ROOT=%SystemDrive%\aseprite"
set "ASEPRITE_BUILD=%ASEPRITE_ROOT%\build"
set "ASEPRITE_BIN=%ASEPRITE_BUILD%\bin"
set "ASEPRITE_EXE=%ASEPRITE_BIN%\aseprite.exe"
set "SKIA_BASE=%SystemDrive%\deps"
set "PROGRAM_FILES_64=%ProgramW6432%"
if not defined PROGRAM_FILES_64 set "PROGRAM_FILES_64=%ProgramFiles%"
set "NINJA_DIR=%PROGRAM_FILES_64%\Ninja"
set "INSTALL_TEMP=%TEMP%\aseprite-windows-installer-%RANDOM%-%RANDOM%"
set "NINJA_ZIP=%INSTALL_TEMP%\ninja-win.zip"
set "NINJA_EXTRACT=%INSTALL_TEMP%\ninja"
set "VS_BOOTSTRAPPER=%INSTALL_TEMP%\vs_community.exe"
set "VSWHERE=%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe"

if not exist "%INSTALL_TEMP%" mkdir "%INSTALL_TEMP%"
if errorlevel 1 (
	echo Could not create temporary folder: %INSTALL_TEMP%
	goto :failed
)

echo.
echo [1/7] Installing Git and CMake when needed...
where.exe git.exe >nul 2>&1
if errorlevel 1 (
	winget install --exact --id Git.Git --source winget --silent --accept-source-agreements --accept-package-agreements
	if errorlevel 1 (
		echo WinGet could not install Git.
		goto :failed
	)
)

where.exe cmake.exe >nul 2>&1
if errorlevel 1 goto :install_cmake
set "CMAKE_VERSION="
for /f "tokens=3" %%V in ('cmake.exe --version') do if not defined CMAKE_VERSION set "CMAKE_VERSION=%%V"
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "try { if ([version]'%CMAKE_VERSION%' -lt [version]'3.24.0') { exit 1 } } catch { exit 1 }"
if errorlevel 1 goto :install_cmake
set "CMAKE_BIN_DIR="
for /f "delims=" %%I in ('where.exe cmake.exe') do if not defined CMAKE_BIN_DIR set "CMAKE_BIN_DIR=%%~dpI"
goto :cmake_ready

:install_cmake
winget install --exact --id Kitware.CMake --source winget --silent --accept-source-agreements --accept-package-agreements --force
if errorlevel 1 (
	echo WinGet could not install or update CMake.
	goto :failed
)
set "PATH=%PROGRAM_FILES_64%\CMake\bin;%ProgramFiles(x86)%\CMake\bin;%PATH%"
set "CMAKE_BIN_DIR="
for /f "delims=" %%I in ('where.exe cmake.exe') do if not defined CMAKE_BIN_DIR set "CMAKE_BIN_DIR=%%~dpI"

:cmake_ready

rem Add the default WinGet installation locations to this process immediately.
set "PATH=%PROGRAM_FILES_64%\Git\cmd;%ProgramFiles(x86)%\Git\cmd;%CMAKE_BIN_DIR%;%PATH%"
set "GIT_BIN_DIR="
for /f "delims=" %%I in ('where.exe git.exe') do if not defined GIT_BIN_DIR set "GIT_BIN_DIR=%%~dpI"
where.exe git.exe >nul 2>&1
if errorlevel 1 (
	echo Git was installed or detected, but git.exe is not on PATH.
	goto :failed
)
where.exe cmake.exe >nul 2>&1
if errorlevel 1 (
	echo CMake was installed or detected, but cmake.exe is not on PATH.
	goto :failed
)

echo.
echo [2/7] Installing Ninja and adding it to PATH...
if not exist "%NINJA_DIR%\ninja.exe" (
	if not exist "%NINJA_EXTRACT%" mkdir "%NINJA_EXTRACT%"
	if errorlevel 1 (
		echo Could not create temporary Ninja folder.
		goto :failed
	)
	curl.exe --fail --location --retry 3 --output "%NINJA_ZIP%" "https://github.com/ninja-build/ninja/releases/latest/download/ninja-win.zip"
	if errorlevel 1 (
		echo Could not download Ninja.
		goto :failed
	)
	set "ASEPRITE_NINJA_ZIP=%NINJA_ZIP%"
	set "ASEPRITE_NINJA_EXTRACT=%NINJA_EXTRACT%"
	powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "try { Expand-Archive -LiteralPath $env:ASEPRITE_NINJA_ZIP -DestinationPath $env:ASEPRITE_NINJA_EXTRACT -Force -ErrorAction Stop } catch { Write-Error $_; exit 1 }"
	if errorlevel 1 (
		echo Could not extract Ninja.
		goto :failed
	)
	if not exist "%NINJA_EXTRACT%\ninja.exe" (
		echo The Ninja download did not contain ninja.exe.
		goto :failed
	)
	if not exist "%NINJA_DIR%" mkdir "%NINJA_DIR%"
	if errorlevel 1 (
		echo Could not create Ninja install folder: %NINJA_DIR%
		goto :failed
	)
	copy /y "%NINJA_EXTRACT%\ninja.exe" "%NINJA_DIR%\ninja.exe" >nul
	if errorlevel 1 (
		echo Could not install ninja.exe to %NINJA_DIR%.
		goto :failed
	)
)
set "PATH=%NINJA_DIR%;%PATH%"
where.exe ninja.exe >nul 2>&1
if errorlevel 1 (
	echo Ninja is not available on PATH.
	goto :failed
)
echo Git:
git.exe --version
if errorlevel 1 goto :failed
echo CMake:
cmake.exe --version
if errorlevel 1 goto :failed
echo Ninja:
ninja.exe --version
if errorlevel 1 goto :failed

echo.
echo [3/7] Checking Visual Studio 2022 and its C++ workload...
set "VS_INSTALL="
if exist "%VSWHERE%" call :find_visual_studio
if errorlevel 1 (
	echo Could not check the Visual Studio installation.
	goto :failed
)

if defined VS_INSTALL goto :vs_ready
set "VS_EXISTING_INSTALL="
call :find_any_visual_studio
if errorlevel 1 (
	echo Could not check for an existing Visual Studio 2022 installation.
	goto :failed
)
if defined VS_EXISTING_INSTALL goto :modify_visual_studio
goto :install_visual_studio

:modify_visual_studio
echo Adding the C++ workload and Windows SDK to "%VS_EXISTING_INSTALL%"...
pushd "%INSTALL_TEMP%"
if errorlevel 1 goto :failed
"%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\setup.exe" modify --installPath "%VS_EXISTING_INSTALL%" --passive --norestart --add Microsoft.VisualStudio.Workload.NativeDesktop --includeRecommended --add Microsoft.VisualStudio.Component.Windows11SDK.26100
set "VS_EXIT_CODE=%ERRORLEVEL%"
popd
goto :check_visual_studio_setup

:install_visual_studio
echo Installing Visual Studio Community 2022, Desktop development with C++, and Windows SDK 10.0.26100...
curl.exe --fail --location --retry 3 --output "%VS_BOOTSTRAPPER%" "https://aka.ms/vs/17/release/vs_community.exe"
if errorlevel 1 (
	echo Could not download the Visual Studio 2022 installer.
	goto :failed
)
"%VS_BOOTSTRAPPER%" --installPath "%PROGRAM_FILES_64%\Microsoft Visual Studio\2022\Community" --passive --wait --norestart --add Microsoft.VisualStudio.Workload.NativeDesktop --includeRecommended --add Microsoft.VisualStudio.Component.Windows11SDK.26100
set "VS_EXIT_CODE=%ERRORLEVEL%"

:check_visual_studio_setup
if "%VS_EXIT_CODE%"=="3010" goto :reboot_required
if "%VS_EXIT_CODE%"=="1641" goto :reboot_required
if not "%VS_EXIT_CODE%"=="0" (
	echo Visual Studio setup failed with exit code %VS_EXIT_CODE%.
	goto :failed
)
set "VS_INSTALL="
call :find_visual_studio
if errorlevel 1 (
	echo Could not verify the Visual Studio installation.
	goto :failed
)
if not defined VS_INSTALL (
	echo Visual Studio setup finished, but the required 2022 C++ components were not found.
	goto :failed
)

:vs_ready
if defined VS_INSTALL echo Visual Studio 2022 C++ tools are ready at "%VS_INSTALL%".

set "VSDEVCMD=%VS_INSTALL%\Common7\Tools\VsDevCmd.bat"
if not exist "%VSDEVCMD%" (
	echo Visual Studio developer command file was not found: %VSDEVCMD%
	goto :failed
)
call "%VSDEVCMD%" -arch=x64
if errorlevel 1 (
	echo Could not initialize the Visual Studio x64 build environment.
	goto :failed
)
set "PATH=%NINJA_DIR%;%CMAKE_BIN_DIR%;%GIT_BIN_DIR%;%PATH%"
where.exe cl.exe >nul 2>&1
if errorlevel 1 (
	echo The Visual Studio C++ compiler cl.exe is not available.
	goto :failed
)
where.exe cmake.exe >nul 2>&1
if errorlevel 1 (
	echo CMake is not available after loading the Visual Studio environment.
	goto :failed
)
set "CMAKE_VERSION="
for /f "tokens=3" %%V in ('cmake.exe --version') do if not defined CMAKE_VERSION set "CMAKE_VERSION=%%V"
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "try { if ([version]'%CMAKE_VERSION%' -lt [version]'3.24.0') { exit 1 } } catch { exit 1 }"
if errorlevel 1 (
	echo CMake 3.24 or newer is required after loading Visual Studio.
	goto :failed
)
echo Using CMake %CMAKE_VERSION% with the Visual Studio x64 compiler.
set "CC=cl.exe"
set "CXX=cl.exe"

echo.
echo [4/7] Cloning Aseprite and downloading its matching Skia library...
if not exist "%ASEPRITE_ROOT%" (
	git clone --recursive https://github.com/aseprite/aseprite.git "%ASEPRITE_ROOT%"
	if errorlevel 1 (
		echo Could not clone the Aseprite repository.
		goto :failed
	)
) else (
	git -C "%ASEPRITE_ROOT%" rev-parse --is-inside-work-tree >nul 2>&1
	if errorlevel 1 (
		echo %ASEPRITE_ROOT% already exists and is not an Aseprite Git checkout.
		echo Move that folder or choose another location, then run this installer again.
		goto :failed
	)
	echo Using the existing Aseprite checkout without pulling or resetting its changes.
)

git -C "%ASEPRITE_ROOT%" submodule update --init --recursive
if errorlevel 1 (
	echo Could not initialize Aseprite Git submodules.
	goto :failed
)

set "SKIA_TAG="
if exist "%ASEPRITE_ROOT%\laf\misc\skia-tag.txt" set /p "SKIA_TAG="<"%ASEPRITE_ROOT%\laf\misc\skia-tag.txt"
if not defined SKIA_TAG set "SKIA_TAG=m124-08a5439a6b"
set "SKIA_DIR=%SKIA_BASE%\skia-%SKIA_TAG%"
set "SKIA_LIBRARY_DIR=%SKIA_DIR%\out\Release-x64"
set "SKIA_LIBRARY=%SKIA_LIBRARY_DIR%\skia.lib"
set "SKIA_ZIP=%INSTALL_TEMP%\Skia-Windows-Release-x64.zip"
set "ASEPRITE_SKIA_ZIP=%SKIA_ZIP%"
set "ASEPRITE_SKIA_DIR=%SKIA_DIR%"

if not exist "%SKIA_LIBRARY%" (
	if not exist "%SKIA_DIR%" mkdir "%SKIA_DIR%"
	if errorlevel 1 (
		echo Could not create Skia folder: %SKIA_DIR%
		goto :failed
	)
	curl.exe --fail --location --retry 3 --output "%SKIA_ZIP%" "https://github.com/aseprite/skia/releases/download/%SKIA_TAG%/Skia-Windows-Release-x64.zip"
	if errorlevel 1 (
		echo Could not download Skia release %SKIA_TAG%.
		goto :failed
	)
	powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "try { Expand-Archive -LiteralPath $env:ASEPRITE_SKIA_ZIP -DestinationPath $env:ASEPRITE_SKIA_DIR -Force -ErrorAction Stop } catch { Write-Error $_; exit 1 }"
	if errorlevel 1 (
		echo Could not extract Skia.
		goto :failed
	)
)
if not exist "%SKIA_LIBRARY%" (
	echo Skia was extracted, but the required library is missing: %SKIA_LIBRARY%
	goto :failed
)
echo Using Skia %SKIA_TAG% from %SKIA_DIR%.

echo.
echo [5/7] Preparing the build folder...
if exist "%ASEPRITE_BUILD%\CMakeCache.txt" (
	findstr.exe /x /c:"CMAKE_GENERATOR:INTERNAL=Ninja" "%ASEPRITE_BUILD%\CMakeCache.txt" >nul
	if errorlevel 1 (
		echo The existing build folder was configured with a generator other than Ninja.
		echo Rename %ASEPRITE_BUILD% and run this installer again. Existing files were left untouched.
		goto :failed
	)
)
if not exist "%ASEPRITE_BUILD%" mkdir "%ASEPRITE_BUILD%"
if errorlevel 1 (
	echo Could not create build folder: %ASEPRITE_BUILD%
	goto :failed
)

echo.
echo [6/7] Configuring and building Aseprite. This can take a while...
cmake -S "%ASEPRITE_ROOT%" -B "%ASEPRITE_BUILD%" -G Ninja -DCMAKE_BUILD_TYPE=RelWithDebInfo -DLAF_BACKEND=skia "-DSKIA_DIR=%SKIA_DIR%" "-DSKIA_LIBRARY_DIR=%SKIA_LIBRARY_DIR%" "-DSKIA_LIBRARY=%SKIA_LIBRARY%"
if errorlevel 1 (
	echo CMake configuration failed.
	goto :failed
)

ninja.exe -C "%ASEPRITE_BUILD%" aseprite
if errorlevel 1 (
	echo The Aseprite build failed. Review the compiler output above.
	goto :failed
)

echo.
echo [7/7] Verifying Aseprite and saving PATH settings...
if not exist "%ASEPRITE_EXE%" (
	echo The build finished, but %ASEPRITE_EXE% was not found.
	goto :failed
)
set "PATH=%ASEPRITE_BIN%;%NINJA_DIR%;%PATH%"
where.exe aseprite >nul 2>&1
if errorlevel 1 (
	echo Aseprite was built, but the aseprite command could not be resolved from PATH.
	goto :failed
)
aseprite --version
if errorlevel 1 (
	echo Aseprite.exe exists but could not run its version check.
	goto :failed
)

set "ASEPRITE_PATH_ENTRIES=%NINJA_DIR%;%ASEPRITE_BIN%;%GIT_BIN_DIR%;%CMAKE_BIN_DIR%"
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "try { $entries = @($env:ASEPRITE_PATH_ENTRIES -split ';' | Where-Object { $_ }); $userPath = [Environment]::GetEnvironmentVariable('Path', 'User'); if ($null -eq $userPath) { $userPath = '' }; $otherPaths = @(); foreach ($current in ($userPath -split ';')) { $current = $current.Trim(); if (-not $current) { continue }; $alreadyAdded = $false; foreach ($entry in $entries) { if ($current.TrimEnd('\') -ieq $entry.TrimEnd('\')) { $alreadyAdded = $true; break } }; if (-not $alreadyAdded) { $otherPaths += $current } }; $userPath = (@($entries + $otherPaths) -join ';'); [Environment]::SetEnvironmentVariable('Path', $userPath, 'User') } catch { Write-Error $_; exit 1 }"
if errorlevel 1 (
	echo Aseprite built successfully, but saving the user PATH failed.
	echo Add these folders to your user PATH manually: %NINJA_DIR% and %ASEPRITE_BIN%
	goto :failed
)

echo.
echo Aseprite setup finished successfully.
echo Executable: %ASEPRITE_EXE%
echo Ninja and Aseprite were added to your user PATH.
echo Open a new terminal window before using the updated PATH.
echo.
rmdir /s /q "%INSTALL_TEMP%" >nul 2>&1
pause
exit /b 0

:find_visual_studio
set "VS_INSTALL="
if not exist "%VSWHERE%" exit /b 1
set "ASEPRITE_VSWHERE=%VSWHERE%"
set "VS_RESULT=%INSTALL_TEMP%\vs-install-path.txt"
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$vswhere = $env:ASEPRITE_VSWHERE; $path = & $vswhere -latest -products Microsoft.VisualStudio.Product.Community -version '[17.0,18.0)' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 Microsoft.VisualStudio.Component.Windows11SDK.26100 -property installationPath; if ($path) { $path | Select-Object -First 1 }" > "%VS_RESULT%"
if errorlevel 1 exit /b 1
if exist "%VS_RESULT%" set /p "VS_INSTALL="<"%VS_RESULT%"
exit /b 0

:find_any_visual_studio
set "VS_EXISTING_INSTALL="
if not exist "%VSWHERE%" exit /b 0
set "ASEPRITE_VSWHERE=%VSWHERE%"
set "VS_RESULT=%INSTALL_TEMP%\vs-install-path.txt"
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$vswhere = $env:ASEPRITE_VSWHERE; $path = & $vswhere -latest -products Microsoft.VisualStudio.Product.Community -version '[17.0,18.0)' -property installationPath; if ($path) { $path | Select-Object -First 1 }" > "%VS_RESULT%"
if errorlevel 1 exit /b 1
if exist "%VS_RESULT%" set /p "VS_EXISTING_INSTALL="<"%VS_RESULT%"
exit /b 0

:reboot_required
echo Visual Studio setup requires a restart before Aseprite can be built.
echo Restart Windows, then run this installer again.
pause
exit /b 1

:failed
echo.
echo Aseprite setup did not finish. Fix the issue shown above and run this file again.
pause
exit /b 1

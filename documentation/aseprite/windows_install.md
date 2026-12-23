# Setup Aseprite for Windows

Run [install_aseprite_windows.bat](install_aseprite_windows.bat). It installs the build tools, downloads the Skia version declared by the Aseprite checkout, builds Aseprite, and adds the installed tools plus Aseprite to your user PATH. It also replaces the old Windows Environment Variables dialog steps from [SET_UP_ASEPRITE_IN_ENVIRONMENT_VARIABLES.md](SET_UP_ASEPRITE_IN_ENVIRONMENT_VARIABLES.md).

The installer targets 64-bit Windows 11 and requires WinGet (`winget`, included with Microsoft's App Installer) and an internet connection. It requests administrator access for Visual Studio and tool installation. Visual Studio 2022 Community, its **Desktop development with C++** workload, and the Windows 11 SDK are installed automatically. A Visual Studio setup that requests a restart must be completed by restarting Windows and running the batch file again.

The source checkout is kept at `%SystemDrive%\aseprite`, Skia is stored in a versioned folder under `%SystemDrive%\deps`, and the executable is built at `%SystemDrive%\aseprite\build\bin\aseprite.exe` (normally `C:\aseprite\build\bin\aseprite.exe`). When re-run, the installer reuses an existing Aseprite checkout without pulling or resetting source changes. Open a new terminal after setup so it receives the updated PATH.

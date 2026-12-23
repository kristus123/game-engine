# Set up Aseprite in PATH on Windows

The [Windows installer](install_aseprite_windows.bat) handles this automatically after it builds Aseprite. It adds the Ninja, Git, and CMake folders and `%SystemDrive%\aseprite\build\bin` (normally `C:\aseprite\build\bin`) to the current user's PATH, so there is no need to edit Environment Variables in Windows. Open a new terminal after setup to load the updated PATH.

The installer verifies the build by running `aseprite.exe --version`. To use a different Aseprite build, add that build's folder containing `aseprite.exe` to your user PATH.

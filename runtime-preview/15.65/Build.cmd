@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if exist "GalWeb.exe" (
  echo GalWeb.exe already exists. Build in a new directory.
  exit /b 1
)
"%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:exe /platform:x64 /optimize+ /r:System.Windows.Forms.dll /out:GalWeb.exe GalWeb.cs
exit /b %errorlevel%
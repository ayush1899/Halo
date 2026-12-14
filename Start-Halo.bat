@echo off
setlocal

set "APP_DIR=%~dp0web"
set "APP_URL=http://localhost:3000"

where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. Install the current LTS version from https://nodejs.org/
  pause
  exit /b 1
)

where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo npm was not found. Reinstall Node.js with npm included.
  pause
  exit /b 1
)

if not exist "%APP_DIR%\node_modules\next\package.json" (
  echo Installing Halo web app dependencies for the first run...
  pushd "%APP_DIR%"
  call npm.cmd ci
  if errorlevel 1 (
    popd
    echo Dependency installation failed.
    pause
    exit /b 1
  )
  popd
)

powershell.exe -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri '%APP_URL%' -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } } catch {}; exit 1" >nul 2>nul
if errorlevel 1 (
  echo Starting Halo web app...
  start "Halo web server" /D "%APP_DIR%" "%ComSpec%" /k "cd /d ""%APP_DIR%"" && call npm.cmd run dev"

  powershell.exe -NoProfile -Command "$end = (Get-Date).AddSeconds(180); do { try { $r = Invoke-WebRequest -UseBasicParsing -Uri '%APP_URL%' -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } } catch {}; Start-Sleep -Seconds 2 } while ((Get-Date) -lt $end); exit 1" >nul 2>nul
  if errorlevel 1 (
    echo Halo did not become ready at %APP_URL%.
    echo Check the Halo web server window for errors.
    pause
    exit /b 1
  )
)

start "" "%APP_URL%"
endlocal

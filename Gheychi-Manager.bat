@echo off
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul
set "ROOT=%~dp0"
set "WEB_PORT=3100"
set "WS_PORT=8787"
title Gheychi Local Platform Manager
color 0B
cd /d "%ROOT%"

goto menu

:menu
cls
echo.
echo  ================================================================
echo                         GHEYCHI MANAGER
echo                   Web  ^|  REST API  ^|  Android
echo  ================================================================
echo.
echo   [1] Start web + REST API + WebSocket
echo   [2] Build, install and launch Android
echo   [3] Open the website in your browser
echo   [4] Check service and device status
echo   [5] Stop web/API and WebSocket services
echo   [6] Install or repair web dependencies
echo   [0] Exit
echo.
set "CHOICE="
set /p "CHOICE=  Choose an option: "
if "%CHOICE%"=="1" (call :start_all & goto menu)
if "%CHOICE%"=="2" (call :android & goto menu)
if "%CHOICE%"=="3" (call :open_site & goto menu)
if "%CHOICE%"=="4" (call :status & goto menu)
if "%CHOICE%"=="5" (call :stop_services & goto menu)
if "%CHOICE%"=="6" (call :install_web & goto menu)
if "%CHOICE%"=="0" goto end
 echo.
echo  Invalid choice. Enter a number from the menu.
timeout /t 2 >nul
goto menu

:check_node
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  ERROR: Node.js is not installed or is not on PATH.
  echo  Install Node.js 22.5 or newer, then reopen this manager.
  exit /b 1
)
node -e "const [a,b]=process.versions.node.split('.').map(Number); if(a<22 || (a===22 && b<5)) process.exit(1)"
if errorlevel 1 (
  echo.
  echo  ERROR: Node.js 22.5 or newer is required for the SQLite API.
  node --version
  exit /b 1
)
exit /b 0

:install_web
cd /d "%ROOT%"
call :check_node
if errorlevel 1 exit /b 1
if not exist "package-lock.json" (
  echo  ERROR: package-lock.json is missing from %ROOT%
  exit /b 1
)
echo.
echo  Installing locked web/API dependencies with npm ci...
call npm ci
if errorlevel 1 (
  echo.
  echo  ERROR: npm ci did not finish. Check internet access and try again.
  exit /b 1
)
if not exist "node_modules\next\dist\bin\next" (
  echo  ERROR: Next.js is still missing after npm ci.
  exit /b 1
)
echo.
echo  Web/API dependencies are ready.
exit /b 0

:ensure_web
cd /d "%ROOT%"
call :check_node
if errorlevel 1 exit /b 1
if not exist "node_modules\next\dist\bin\next" (
  echo  First run: installing web/API dependencies...
  call :install_web
  if errorlevel 1 exit /b 1
)
exit /b 0

:start_all
cd /d "%ROOT%"
call :ensure_web
if errorlevel 1 goto start_failed
call :port_open 3100
if not errorlevel 1 (
  call :check_api
  if errorlevel 1 (
    echo.
    echo  Port 3100 has a listener, but it is NOT serving this project's API correctly.
    call :show_port_owner 3100
    set "RESTART_PORT="
    set /p "RESTART_PORT=  Type RESTART to stop that listener and start Gheychi, or Enter to cancel: "
    if /i not "!RESTART_PORT!"=="RESTART" (
      echo  Cancelled. Nothing was stopped.
      exit /b 1
    )
    call :stop_port 3100
    if errorlevel 1 exit /b 1
    timeout /t 2 /nobreak >nul
  ) else (
    echo  Gheychi web/API is already healthy on port 3100.
  )
)
call :port_open 3100
if errorlevel 1 (
  echo  Starting website and REST API at http://localhost:3100 ...
  start "Gheychi Web and REST API - 3100" /D "%ROOT%" "%ComSpec%" /k "npm run dev"
)
call :port_open 8787
if not errorlevel 1 (
  call :check_ws
  if errorlevel 1 (
    echo.
    echo  Port 8787 has a listener, but it did not answer as Gheychi WebSocket.
    call :show_port_owner 8787
    set "RESTART_PORT="
    set /p "RESTART_PORT=  Type RESTART to stop that listener and start Gheychi WebSocket, or Enter to cancel: "
    if /i not "!RESTART_PORT!"=="RESTART" (
      echo  Cancelled. Nothing was stopped.
      exit /b 1
    )
    call :stop_port 8787
    if errorlevel 1 exit /b 1
    timeout /t 2 /nobreak >nul
  ) else (
    echo  Gheychi WebSocket is already healthy on port 8787.
  )
)
call :port_open 8787
if errorlevel 1 (
  echo  Starting WebSocket service at ws://localhost:8787 ...
  start "Gheychi WebSocket - 8787" /D "%ROOT%" "%ComSpec%" /k "npm run ws"
)
echo.
echo  Waiting for the web/API and WebSocket to respond...
set "API_READY="
set "WS_READY="
for /L %%I in (1,1,30) do (
  if not defined API_READY (
    call :check_api
    if not errorlevel 1 set "API_READY=1"
  )
  if not defined WS_READY (
    call :check_ws
    if not errorlevel 1 set "WS_READY=1"
  )
  if not defined API_READY if not defined WS_READY timeout /t 1 /nobreak >nul
)
if not defined API_READY (
  echo  ERROR: Web/API did not become healthy. Read the Gheychi Web/API window for its error.
  exit /b 1
)
if not defined WS_READY (
  echo  ERROR: WebSocket did not become healthy. Read its Gheychi window for its error.
  exit /b 1
)
echo  READY  Website + REST API: http://localhost:3100
echo  READY  WebSocket: ws://localhost:8787
echo.
echo  Keep both service windows open while using the platform.
echo  Choose [2] to build/install Android or [3] to open the website.
exit /b 0

:start_failed
echo.
echo  Could not start the platform because the Node.js check or dependency setup failed.
exit /b 1

:port_open
netstat -ano | findstr ":%~1 " | findstr "LISTENING" >nul
exit /b %ERRORLEVEL%

:check_api
node -e "fetch('http://127.0.0.1:3100/api/v1/auth').then(r=>process.exit(r.status<500 && (r.headers.get('content-type')||'').includes('application/json') ? 0 : 1)).catch(()=>process.exit(1))" >nul 2>nul
exit /b %ERRORLEVEL%

:check_ws
node -e "const W=require('ws');const w=new W('ws://127.0.0.1:8787');const t=setTimeout(()=>{w.terminate();process.exit(1)},2500);w.on('open',()=>{clearTimeout(t);w.close();process.exit(0)});w.on('error',()=>{clearTimeout(t);process.exit(1)})" >nul 2>nul
exit /b %ERRORLEVEL%

:show_port_owner
netstat -ano | findstr ":%~1 " | findstr "LISTENING"
exit /b 0

:stop_port
for /f "tokens=5" %%P in ('netstat -ano ^| findstr ":%~1 " ^| findstr "LISTENING"') do (
  echo  Stopping PID %%P on port %~1...
  taskkill /PID %%P /T /F >nul 2>nul
)
exit /b 0

:open_site
call :check_api
if errorlevel 1 (
  echo  Website/API is not healthy. Starting or repairing services first...
  call :start_all
  if errorlevel 1 exit /b 1
)
start "" "http://localhost:3100"
exit /b 0

:status
cls
echo.
echo  --------------------- GHEYCHI SERVICE STATUS ---------------------
call :port_open 3100
if errorlevel 1 goto status_api_stopped
call :check_api
if errorlevel 1 goto status_api_broken
echo  READY    Web + REST API (port 3100)
goto status_ws
:status_api_stopped
echo  STOPPED  Web + REST API (port 3100)
goto status_ws
:status_api_broken
echo  BROKEN   Listener on 3100 is not a healthy Gheychi API
:status_ws
call :port_open 8787
if errorlevel 1 goto status_ws_stopped
call :check_ws
if errorlevel 1 goto status_ws_broken
echo  READY    WebSocket (port 8787)
goto status_details
:status_ws_stopped
echo  STOPPED  WebSocket (port 8787)
goto status_details
:status_ws_broken
echo  BROKEN   Listener on 8787 is not a healthy WebSocket
:status_details
echo.
echo  Listener PID details:
call :show_port_owner 3100
call :show_port_owner 8787
echo.
if not defined ANDROID_SDK_ROOT if defined ANDROID_HOME set "ANDROID_SDK_ROOT=%ANDROID_HOME%"
if not defined ANDROID_SDK_ROOT if exist "%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" set "ANDROID_SDK_ROOT=%LOCALAPPDATA%\Android\Sdk"
if not defined ANDROID_SDK_ROOT if exist "%USERPROFILE%\AppData\Local\Android\Sdk\platform-tools\adb.exe" set "ANDROID_SDK_ROOT=%USERPROFILE%\AppData\Local\Android\Sdk"
if defined ANDROID_SDK_ROOT set "PATH=%ANDROID_SDK_ROOT%\platform-tools;%PATH%"
where node >nul 2>nul
if errorlevel 1 (echo Node.js: not found on PATH) else (node --version)
where adb >nul 2>nul
if errorlevel 1 (
  if defined ANDROID_SDK_ROOT (
    if exist "%ANDROID_SDK_ROOT%\platform-tools\adb.exe" (
      echo.
      echo  Android device list:
      "%ANDROID_SDK_ROOT%\platform-tools\adb.exe" devices
    ) else (
      echo Android adb: not found on PATH or in ANDROID_SDK_ROOT.
    )
  ) else (
    echo Android adb: not found on PATH; Android SDK may not be configured.
  )
) else (
  echo.
  echo  Android device list:
  adb devices
)
echo.
pause
exit /b 0

:stop_services
cls
echo.
echo  This stops the process listening on development ports 3100 and 8787.
echo  If another app is using either port, it will be stopped too.
echo.
set "CONFIRM_STOP="
set /p "CONFIRM_STOP=  Type STOP to confirm, or press Enter to cancel: "
if /i not "!CONFIRM_STOP!"=="STOP" (
  echo  Cancelled. No processes stopped.
  timeout /t 2 >nul
  exit /b 0
)
call :stop_port 3100
call :stop_port 8787
echo.
echo  Stop command finished. Use [4] to check ports again.
pause
exit /b 0

:android
cd /d "%ROOT%"
call :start_all
if errorlevel 1 exit /b 1

if not defined JAVA_HOME if exist "%ProgramFiles%\Android\Android Studio\jbr\bin\java.exe" set "JAVA_HOME=%ProgramFiles%\Android\Android Studio\jbr"
if not defined JAVA_HOME if exist "%ProgramFiles%\Eclipse Adoptium\jdk-17.0.16.8-hotspot\bin\java.exe" set "JAVA_HOME=%ProgramFiles%\Eclipse Adoptium\jdk-17.0.16.8-hotspot"
if defined JAVA_HOME (
  if not exist "%JAVA_HOME%\bin\java.exe" (
    echo  ERROR: JAVA_HOME does not point to Java: %JAVA_HOME%
    pause
    exit /b 1
  )
) else (
  where java >nul 2>nul
  if errorlevel 1 (
    echo.
    echo  ERROR: JDK 17 not found. Install Android Studio or JDK 17 and set JAVA_HOME.
    pause
    exit /b 1
  )
)

if not defined ANDROID_SDK_ROOT if defined ANDROID_HOME set "ANDROID_SDK_ROOT=%ANDROID_HOME%"
if not defined ANDROID_SDK_ROOT if exist "%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" set "ANDROID_SDK_ROOT=%LOCALAPPDATA%\Android\Sdk"
if not defined ANDROID_SDK_ROOT if exist "%USERPROFILE%\AppData\Local\Android\Sdk\platform-tools\adb.exe" set "ANDROID_SDK_ROOT=%USERPROFILE%\AppData\Local\Android\Sdk"
if defined ANDROID_SDK_ROOT set "PATH=%ANDROID_SDK_ROOT%\platform-tools;%PATH%"
where adb >nul 2>nul
if errorlevel 1 (
  echo.
  echo  ERROR: adb is missing. Install Android SDK Platform-Tools and add them to PATH,
  echo  or set ANDROID_SDK_ROOT to your Android SDK folder.
  pause
  exit /b 1
)
if defined ANDROID_SDK_ROOT echo sdk.dir=%ANDROID_SDK_ROOT:\=/%>"%ROOT%android\local.properties"

set "USB_DEVICE="
set "EMU_DEVICE="
for /f "skip=1 tokens=1,2" %%A in ('adb devices') do (
  if "%%B"=="device" if not "%%A"=="" (
    echo %%A | findstr /b /c:"emulator-" >nul
    if not errorlevel 1 (
      if not defined EMU_DEVICE set "EMU_DEVICE=%%A"
    ) else (
      if not defined USB_DEVICE set "USB_DEVICE=%%A"
    )
  )
)
if defined USB_DEVICE (
  set "DEVICE=!USB_DEVICE!"
  set "API_URL=http://127.0.0.1:3100/"
  set "WS_URL=ws://127.0.0.1:8787"
  echo  Using USB-connected Android phone: !DEVICE!
  adb -s "!DEVICE!" reverse tcp:3100 tcp:3100
  if errorlevel 1 (echo  ERROR: API USB forwarding failed.& pause & exit /b 1)
  adb -s "!DEVICE!" reverse tcp:8787 tcp:8787
  if errorlevel 1 (echo  ERROR: WebSocket USB forwarding failed.& pause & exit /b 1)
) else if defined EMU_DEVICE (
  set "DEVICE=!EMU_DEVICE!"
  set "API_URL=http://10.0.2.2:3100/"
  set "WS_URL=ws://10.0.2.2:8787"
  echo  Using Android emulator: !DEVICE!
) else (
  echo.
  echo  ERROR: No authorized Android device or emulator found.
  echo  Enable USB debugging and accept the phone prompt, or start an emulator.
  adb devices
  pause
  exit /b 1
)

echo.
echo  Building Android app (offline first; online mirror fallback if needed)...
cd /d "%ROOT%android"
if not exist "settings.gradle.kts" (
  echo  ERROR: Android Gradle settings file is missing from %ROOT%android
  pause
  exit /b 1
)
call gradlew.bat --no-daemon --offline -PgheychiApiBaseUrl=!API_URL! -PgheychiWsUrl=!WS_URL! :app:assembleDebug
if errorlevel 1 (
  echo  Offline build did not succeed. Retrying with configured Maven mirrors...
  call gradlew.bat --no-daemon -PgheychiApiBaseUrl=!API_URL! -PgheychiWsUrl=!WS_URL! :app:assembleDebug
  if errorlevel 1 (
    echo.
    echo  ERROR: Android build failed. Review Gradle output and check the Android SDK/JDK setup.
    pause
    exit /b 1
  )
)
set "APK=%ROOT%android\app\build\outputs\apk\debug\app-debug.apk"
if not exist "!APK!" (
  echo  ERROR: APK was not created at !APK!
  pause
  exit /b 1
)
echo.
echo  Installing Gheychi on !DEVICE!...
adb -s "!DEVICE!" install -r "!APK!"
if errorlevel 1 (
  echo  ERROR: APK installation failed.
  pause
  exit /b 1
)
echo  Launching Android app...
adb -s "!DEVICE!" shell monkey -p app.shears.android 1
if errorlevel 1 (
  echo  ERROR: APK installed but could not be launched.
  pause
  exit /b 1
)
echo.
echo  Android app launched. Keep the Web/API and WebSocket windows open.
pause
exit /b 0

:end
endlocal
exit /b 0

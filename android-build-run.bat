@echo off
setlocal
cd /d "%~dp0android"

if not exist "gradlew.bat" (
  echo ERROR: Android Gradle wrapper was not found. Keep this BAT file in the Gheychi project root.
  pause
  exit /b 1
)

if not defined JAVA_HOME if exist "%ProgramFiles%\Android\Android Studio\jbr\bin\java.exe" set "JAVA_HOME=%ProgramFiles%\Android\Android Studio\jbr"
if not defined JAVA_HOME if exist "%ProgramFiles(x86)%\Android\Android Studio\jbr\bin\java.exe" set "JAVA_HOME=%ProgramFiles(x86)%\Android\Android Studio\jbr"
if not defined JAVA_HOME (
  where java >nul 2>nul
  if errorlevel 1 (
    echo ERROR: Java 17 was not found. Install JDK 17 or set JAVA_HOME, then reopen this window.
    pause
    exit /b 1
  )
) else if not exist "%JAVA_HOME%\bin\java.exe" (
  echo ERROR: JAVA_HOME does not point to a Java installation: %JAVA_HOME%
  pause
  exit /b 1
)

if not defined ANDROID_SDK_ROOT if defined ANDROID_HOME set "ANDROID_SDK_ROOT=%ANDROID_HOME%"
if not defined ANDROID_SDK_ROOT if exist "%LOCALAPPDATA%\Android\Sdk" set "ANDROID_SDK_ROOT=%LOCALAPPDATA%\Android\Sdk"
if not defined ANDROID_SDK_ROOT if exist "%USERPROFILE%\AppData\Local\Android\Sdk" set "ANDROID_SDK_ROOT=%USERPROFILE%\AppData\Local\Android\Sdk"

if defined ANDROID_SDK_ROOT (
  set "PATH=%ANDROID_SDK_ROOT%\platform-tools;%PATH%"
  if not exist "local.properties" echo sdk.dir=%ANDROID_SDK_ROOT:\=/%>"local.properties"
)

where adb >nul 2>nul
if errorlevel 1 (
  echo ERROR: adb was not found. Install Android SDK Platform-Tools and add platform-tools to PATH,
  echo or set ANDROID_SDK_ROOT to your Android SDK location.
  pause
  exit /b 1
)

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
  set "DEVICE=%USB_DEVICE%"
  set "API_URL=http://127.0.0.1:3100/"
  set "WS_URL=ws://127.0.0.1:8787"
  set "USE_REVERSE=1"
) else if defined EMU_DEVICE (
  set "DEVICE=%EMU_DEVICE%"
  set "API_URL=http://10.0.2.2:3100/"
  set "WS_URL=ws://10.0.2.2:8787"
  set "USE_REVERSE=0"
) else (
  echo ERROR: No Android device or emulator is connected.
  echo Enable USB debugging and accept the device prompt, or start an emulator, then retry.
  adb devices
  pause
  exit /b 1
)
echo Target Android device: %DEVICE%

netstat -ano | findstr ":3100" | findstr "LISTENING" >nul
if errorlevel 1 (
  if exist "%~dp0web-api.bat" (
    echo Starting the web/API services in a separate window...
    start "Gheychi Web and API" "%~dp0web-api.bat"
    echo Waiting for the API on port 3100...
    set "API_READY="
    for /L %%i in (1,1,40) do (
      if not defined API_READY (
        node -e "fetch('http://127.0.0.1:3100/api/v1/auth').then(r=>process.exit(r.status<500?0:1)).catch(()=>process.exit(1))" >nul 2>nul
        if not errorlevel 1 set "API_READY=1"
        if not defined API_READY timeout /t 2 /nobreak >nul
      )
    )
    if not defined API_READY (
      echo ERROR: The API did not respond on port 3100.
      echo Check the separate web/API window, then run this script again.
      pause
      exit /b 1
    )
  ) else (
    echo ERROR: web-api.bat was not found and no service is listening on port 3100.
    pause
    exit /b 1
  )
) else (
  echo Web/API is already listening on port 3100.
)

if "%USE_REVERSE%"=="1" (
  echo Forwarding development ports to the USB-connected phone...
  adb -s "%DEVICE%" reverse tcp:3100 tcp:3100
  if errorlevel 1 (
    echo ERROR: Could not forward API port 3100.
    pause
    exit /b 1
  )
  adb -s "%DEVICE%" reverse tcp:8787 tcp:8787
  if errorlevel 1 (
    echo ERROR: Could not forward WebSocket port 8787.
    pause
    exit /b 1
  )
) else (
  echo Emulator selected. Using host URLs %API_URL% and %WS_URL%.
)

echo.
echo Building Android debug APK (offline first; online mirror fallback if needed)...
if defined JAVA_HOME (
  call gradlew.bat --no-daemon --offline -PgheychiApiBaseUrl=%API_URL% -PgheychiWsUrl=%WS_URL% :app:assembleDebug
) else (
  call gradlew.bat --no-daemon --offline -PgheychiApiBaseUrl=%API_URL% -PgheychiWsUrl=%WS_URL% :app:assembleDebug
)
if errorlevel 1 (
  echo Offline build failed. Retrying with configured Maven mirrors...
  call gradlew.bat --no-daemon -PgheychiApiBaseUrl=%API_URL% -PgheychiWsUrl=%WS_URL% :app:assembleDebug
  if errorlevel 1 (
    echo ERROR: Android build failed. Review Gradle output and install Android SDK build-tools.
    pause
    exit /b 1
  )
)

set "APK=%~dp0app\build\outputs\apk\debug\app-debug.apk"
if not exist "%APK%" (
  echo ERROR: Expected APK not found: %APK%
  pause
  exit /b 1
)

echo Installing Gheychi on %DEVICE%...
adb -s "%DEVICE%" install -r "%APK%"
if errorlevel 1 (
  echo ERROR: APK installation failed.
  pause
  exit /b 1
)

echo Launching Gheychi...
adb -s "%DEVICE%" shell monkey -p apk.gheychi.app 1
if errorlevel 1 (
  echo ERROR: Installed, but could not launch the Android app.
  pause
  exit /b 1
)

echo.
echo Gheychi is installed and launching. Keep the web/API window open.
echo API: %API_URL%   WebSocket: %WS_URL%
pause

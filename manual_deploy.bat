@echo off
TITLE TAP System Deployment (Debug Mode)
echo ==========================================
echo TAP System - Manual Deployment (DEBUG)
echo ==========================================
echo.

echo 1. Authenticating...
echo ------------------------------------------
echo Please sign in. The browser window might hide behind this one.
echo ------------------------------------------
if exist "node_modules\.bin\firebase.cmd" (
    call "node_modules\.bin\firebase.cmd" login
) else (
    call npx firebase login
)

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Login failed! We cannot proceed.
    echo Please try running this script again.
    pause
    exit /b
)

echo.
echo 2. Verifying Project Access...
echo ------------------------------------------
if exist "node_modules\.bin\firebase.cmd" (
    call "node_modules\.bin\firebase.cmd" projects:list
) else (
    call npx firebase projects:list
)
echo.
echo Check the list above. Do you see 'comercial-cleaner'?
pause

echo.
echo 3. Building Application...
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Build failed!
    pause
    exit /b
)

echo.
echo 4. Deploying to 'comercial-cleaner'...
echo ------------------------------------------
if exist "node_modules\.bin\firebase.cmd" (
    call "node_modules\.bin\firebase.cmd" deploy --project comercial-cleaner
) else (
    call npx firebase deploy --project comercial-cleaner
)

echo.
echo ==========================================
echo Deployment finished. 
echo 1. Look for 'Deploy complete!' above.
echo 2. Look for the 'Hosting URL'.
echo ==========================================
pause

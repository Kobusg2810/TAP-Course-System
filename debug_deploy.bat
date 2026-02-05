@echo off
echo ====================================================
echo   TAP System - Deployment Debugger
echo ====================================================
echo.
echo 1. Running 'npm run deploy'...
echo    (This might take a minute, please wait)
echo.

call npm run deploy > debug_log.txt 2>&1

echo 2. Process complete.
echo.
echo 3. Opening 'debug_log.txt' so you can see what happened...
notepad debug_log.txt

pause

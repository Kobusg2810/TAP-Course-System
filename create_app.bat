@echo off
echo Creating new Web App 'TAP System' in project 'comercial-cleaner'...
call "node_modules\.bin\firebase.cmd" apps:create web "TAP System" --project comercial-cleaner
echo.
echo ==========================================
echo Fetching new configuration...
call "node_modules\.bin\firebase.cmd" apps:sdkconfig web --project comercial-cleaner
echo ==========================================
pause

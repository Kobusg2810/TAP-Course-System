@echo off
echo Fetching configuration for 'comercial-cleaner'...
call "node_modules\.bin\firebase.cmd" apps:sdkconfig web --project comercial-cleaner
pause

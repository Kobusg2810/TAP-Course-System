@echo off
echo Locking down Firestore Rules...
call "node_modules\.bin\firebase.cmd" deploy --only firestore:rules --project comercial-cleaner
echo.
echo Rules updated to require Authentication.
pause

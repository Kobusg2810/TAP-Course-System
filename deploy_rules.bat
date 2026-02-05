@echo off
echo Deploying Firestore Rules...
if exist "node_modules\.bin\firebase.cmd" (
    call "node_modules\.bin\firebase.cmd" deploy --only firestore:rules --project comercial-cleaner
) else (
    call npx firebase deploy --only firestore:rules --project comercial-cleaner
)
echo.
echo Rules deployed. It may take up to 60 seconds to propagate.
pause

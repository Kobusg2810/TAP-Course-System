@echo off
echo ========================================================
echo FIREBASE LOGIN HELPER
echo ========================================================
echo.
echo 1. I will now launch the Google Login page in your browser.
echo 2. Please log in with the account: kobus@speccon.co.za
echo 3. Copy the code from the browser.
echo 4. Come back here and PASTE it when prompted.
echo.
echo Starting...
echo.
call npx -y firebase-tools login --no-localhost
echo.
echo Login process finished.
pause

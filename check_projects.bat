@echo off
TITLE Firebase Project List
echo ==========================================
echo Your Available Firebase Projects
echo ==========================================
echo.
echo Loading list... (this make take a few seconds)
echo.

call npm run list-projects

echo.
echo ==========================================
echo Please look for the correct 'Project ID' in the list above.
echo It usually looks like 'tap-system-12345' or similar.
echo ==========================================
pause

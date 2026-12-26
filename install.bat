@echo off
echo ============================================
echo   merchant.ci - Installation Rapide
echo ============================================
echo.
echo Lancement de l'installation automatique...
echo.
powershell -ExecutionPolicy Bypass -File "%~dp0installer.ps1" %*
echo.
pause
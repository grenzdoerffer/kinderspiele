@echo off
chcp 65001 >nul
title Spieleseite
python "%~dp0webspace.py" passwort
echo.
echo Zum Schliessen eine Taste druecken.
pause >nul

@echo off
chcp 65001 >nul
title Spieleseite
echo Es oeffnet sich ein eigenes Fenster. Dieses hier bitte offen lassen.
python "%~dp0webspace_fenster.py" einrichten
if errorlevel 1 pause

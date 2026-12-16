@echo off
setlocal
title Portal Sorteos - Detener Front

rem Sin parametro: el modo local. Con "servidor": el de la red
set "MODO=LOCAL"
set "PUERTO=4200"
if /i not "%~1"=="servidor" goto :modo_listo
set "MODO=SERVIDOR"
set "PUERTO=4201"
:modo_listo

echo ============================================================
echo   PORTAL DE SORTEOS - DETENIENDO FRONT - MODO %MODO%
echo ============================================================
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0detener.ps1" -Puerto %PUERTO% -Nombre "Front (%MODO%)"
if errorlevel 1 (
    echo.
    pause
    exit /b 1
)
echo.
echo Esta ventana se cierra sola.
timeout /t 4 >nul
exit /b 0

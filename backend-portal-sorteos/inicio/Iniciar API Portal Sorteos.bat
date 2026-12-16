@echo off
setlocal EnableDelayedExpansion
title Portal Sorteos - API (Backend)

rem ============================================================
rem  CONFIGURACION
rem ============================================================
rem Este archivo esta en backend-portal-sorteos\inicio
for %%D in ("%~dp0..") do set "BACK=%%~fD"
set "XAMPP=C:\xampp"
rem Sin parametro: solo este computador. Con "servidor": tambien los demas de la red
set "MODO=LOCAL"
set "PUERTO_API=8000"
set "ESCUCHA=127.0.0.1"
set "IP=localhost"
if /i not "%~1"=="servidor" goto :modo_listo
set "MODO=SERVIDOR"
set "PUERTO_API=8001"
set "ESCUCHA=0.0.0.0"
rem Carpeta propia: los dos modos pueden estar abiertos a la vez
set "CARPETA_LOGS=%BACK%\logs\servidor"
set "IP=%COMPUTERNAME%"
for /f "delims=" %%I in ('powershell -NoProfile -Command "try { (New-Object Net.Sockets.UdpClient 10.255.255.255,9).Client.LocalEndPoint.Address.IPAddressToString } catch { }"') do set "IP=%%I"
title Portal Sorteos - API (SERVIDOR)
:modo_listo

echo ============================================================
echo   PORTAL DE SORTEOS - INICIANDO API (BACKEND) - MODO %MODO%
echo ============================================================
echo.

rem ------------------------------------------------------------
echo [1/6] Verificando carpeta del backend...
if not exist "%BACK%\app\main.py" (
    set "MSG=No se encontro el backend en: %BACK%"
    goto :fallo
)
cd /d "%BACK%"
echo       OK - %BACK%

rem ------------------------------------------------------------
echo [2/6] Verificando Python y entorno virtual...
if not exist "venv\Scripts\python.exe" (
    echo       No existe el entorno virtual, se va a crear...
    call :buscar_python
    if not defined PYBASE (
        set "MSG=No se encontro Python 3.10 o mayor. Ejecute primero Instalar API Portal Sorteos.bat."
        goto :fallo
    )
    echo       Usando: !PYBASE!
    "!PYBASE!" -m venv venv
    if errorlevel 1 (
        set "MSG=No se pudo crear el entorno virtual."
        goto :fallo
    )
)
set "PY=%BACK%\venv\Scripts\python.exe"
"%PY%" -c "import sys; sys.exit(0 if sys.version_info >= (3,10) else 1)" >nul 2>&1
if errorlevel 1 (
    set "MSG=El entorno virtual no funciona o usa Python menor a 3.10. Borra la carpeta venv y ejecuta de nuevo."
    goto :fallo
)
for /f "delims=" %%V in ('"%PY%" --version') do echo       OK - %%V

rem ------------------------------------------------------------
echo [3/6] Verificando librerias de Python...
call :revisar_librerias
if errorlevel 1 (
    echo       Faltan librerias, instalando requirements.txt...
    "%PY%" -m pip install -r requirements.txt
    call :revisar_librerias
    if errorlevel 1 (
        set "MSG=No se pudieron instalar las librerias. Revisa la conexion a internet."
        goto :fallo
    )
)
echo       OK - Librerias instaladas

rem ------------------------------------------------------------
echo [4/6] Verificando archivo .env...
if not exist ".env" (
    echo       No existe .env, se crea con crear_env.py...
    "%PY%" crear_env.py >nul
    if not exist ".env" (
        set "MSG=No se pudo crear el archivo .env"
        goto :fallo
    )
)
set "DBHOST=localhost"
set "DBPORT=3306"
set "DBUSER=root"
set "DBPASS="
set "DBNAME=sorteos"
for /f "usebackq eol=# tokens=1,* delims==" %%A in (".env") do (
    if "%%A"=="DATABASE_HOST" set "DBHOST=%%B"
    if "%%A"=="DATABASE_PORT" set "DBPORT=%%B"
    if "%%A"=="DATABASE_USER" set "DBUSER=%%B"
    if "%%A"=="DATABASE_PASSWORD" set "DBPASS=%%B"
    if "%%A"=="DATABASE_NAME" set "DBNAME=%%B"
)
echo       OK - BD: %DBUSER%@%DBHOST%:%DBPORT%/%DBNAME%

rem ------------------------------------------------------------
echo [5/6] Verificando MySQL (XAMPP)...
call :puerto_en_uso %DBPORT%
if not errorlevel 1 goto :mysql_ok
set "ES_LOCAL=0"
if /i "%DBHOST%"=="localhost" set "ES_LOCAL=1"
if "%DBHOST%"=="127.0.0.1" set "ES_LOCAL=1"
if "%ES_LOCAL%"=="0" (
    set "MSG=MySQL no responde en %DBHOST%:%DBPORT%. Verifica que el servidor de BD este encendido."
    goto :fallo
)
if not exist "%XAMPP%\mysql_start.bat" (
    set "MSG=MySQL esta apagado y no se encontro XAMPP en %XAMPP%. Enciende MySQL manualmente."
    goto :fallo
)
echo       MySQL esta apagado, encendiendolo desde XAMPP...
start "MySQL (XAMPP) - NO CERRAR" /min "%XAMPP%\mysql_start.bat"
set /a ESPERA=0
:esperar_mysql
ping -n 3 127.0.0.1 >nul
set /a ESPERA+=2
call :puerto_en_uso %DBPORT%
if not errorlevel 1 goto :mysql_ok
if %ESPERA% geq 40 (
    set "MSG=MySQL no arranco en 40 segundos. Abre el XAMPP Control Panel y enciendelo manualmente."
    goto :fallo
)
goto :esperar_mysql

:mysql_ok
echo       OK - MySQL escuchando en el puerto %DBPORT%

set "MYSQL=%XAMPP%\mysql\bin\mysql.exe"
if exist "%MYSQL%" (
    set "MYSQL_ARGS=-h %DBHOST% -P %DBPORT% -u %DBUSER%"
    if defined DBPASS set "MYSQL_ARGS=!MYSQL_ARGS! -p%DBPASS%"
    "%MYSQL%" !MYSQL_ARGS! -e "USE %DBNAME%" >nul 2>&1
    if errorlevel 1 (
        echo       La base de datos %DBNAME% no existe, creandola...
        "%MYSQL%" !MYSQL_ARGS! --default-character-set=utf8mb4 < "BD\01_esquema.sql"
        "%MYSQL%" !MYSQL_ARGS! --default-character-set=utf8mb4 < "BD\02_datos_iniciales.sql"
        "%MYSQL%" !MYSQL_ARGS! -e "USE %DBNAME%" >nul 2>&1
        if errorlevel 1 (
            set "MSG=No se pudo acceder ni crear la base de datos %DBNAME%. Revisa usuario y contrasena en .env"
            goto :fallo
        )
    )
    echo       OK - Base de datos %DBNAME% disponible
) else (
    echo       AVISO - No se encontro mysql.exe, no se valida la base de datos.
)

rem ------------------------------------------------------------
echo [6/6] Verificando que el puerto %PUERTO_API% este libre...
call :puerto_en_uso %PUERTO_API%
if not errorlevel 1 (
    set "MSG=El puerto %PUERTO_API% ya esta en uso. Probablemente la API ya esta corriendo en otra ventana."
    goto :fallo
)
echo       OK - Puerto libre

echo.
echo ============================================================
echo   TODO LISTO - Levantando la API
echo   API:           http://%IP%:%PUERTO_API%
echo   Documentacion: http://%IP%:%PUERTO_API%/docs
echo   Para detenerla: cierra esta ventana o presiona Ctrl+C
echo ============================================================
echo.
"%PY%" -m uvicorn app.main:app --host %ESCUCHA% --port %PUERTO_API%
echo.
echo La API se detuvo.
pause
exit /b 0

rem ============================================================
rem  FUNCIONES
rem ============================================================
:fallo
echo.
echo ************************************************************
echo   ERROR: !MSG!
echo ************************************************************
echo.
pause
exit /b 1

:buscar_python
rem Prueba, en orden: el lanzador py, el python del PATH y las carpetas de instalacion de siempre
set "PYBASE="
for /f "delims=" %%P in ('py -3 -c "import sys; print(sys.executable)" 2^>nul') do call :probar_python "%%P"
if defined PYBASE exit /b 0
for /f "delims=" %%P in ('where python 2^>nul') do call :probar_python "%%P"
if defined PYBASE exit /b 0
for /d %%D in ("%LOCALAPPDATA%\Programs\Python\Python3*" "%ProgramFiles%\Python3*" "C:\Python3*") do call :probar_python "%%D\python.exe"
exit /b 0

:probar_python
rem El python.exe de WindowsApps solo abre la Tienda de Microsoft: no sirve
if defined PYBASE exit /b 0
if not exist "%~1" exit /b 0
echo "%~1" | "%SystemRoot%\System32\findstr.exe" /i "WindowsApps" >nul && exit /b 0
"%~1" -c "import sys; sys.exit(0 if sys.version_info >= (3,10) else 1)" >nul 2>&1
if not errorlevel 1 set "PYBASE=%~1"
exit /b 0

:revisar_librerias
"%PY%" -c "import fastapi, uvicorn, multipart, aiomysql, pymysql, jose, bcrypt, pydantic_settings, polars, fastexcel, xlsxwriter" >nul 2>&1
exit /b %errorlevel%

:puerto_en_uso
rem Devuelve 0 si hay algo escuchando en el puerto %1, 1 si esta libre
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort %1 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"
exit /b %errorlevel%

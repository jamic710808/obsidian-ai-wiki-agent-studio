@echo off
chcp 65001 >nul
setlocal EnableExtensions

set "ROOT=%~dp0"
set "BACKEND_DIR=%ROOT%backend"
set "PYTHON_EXE=%BACKEND_DIR%\.venv\Scripts\python.exe"
set "APP_URL=http://127.0.0.1:8765"
set "HEALTH_URL=%APP_URL%/api/v1/health"
set "WIN_TITLE=FF-LLM-Wiki 平台服務"

if /I "%~1"=="start" goto :DO_START
if /I "%~1"=="stop" goto :DO_STOP
if /I "%~1"=="restart" goto :DO_RESTART
if /I "%~1"=="status" goto :SHOW_STATUS_ONLY

:MENU
cls
echo ============================================================
echo   FF - LLM Wiki 知識庫平台 · 快速啟閉工具
echo ============================================================
call :CHECK_RUNNING
if "%IS_RUNNING%"=="1" (
    echo   目前狀態：運行中 ^(%APP_URL%^)
) else (
    echo   目前狀態：未啟動
)
echo ------------------------------------------------------------
echo   [1] 啟動平台並開啟瀏覽器
echo   [2] 關閉平台 ^(停止 8765 / 8766 服務^)
echo   [3] 重新啟動平台
echo   [4] 僅開啟瀏覽器頁面
echo   [0] 離開
echo ============================================================
set "CHOICE="
set /p "CHOICE=請輸入選項編號 (預設 1): "
if not defined CHOICE set "CHOICE=1"

if "%CHOICE%"=="1" goto :DO_START
if "%CHOICE%"=="2" goto :DO_STOP
if "%CHOICE%"=="3" goto :DO_RESTART
if "%CHOICE%"=="4" goto :OPEN_BROWSER
if "%CHOICE%"=="0" exit /b 0
echo.
echo 無效選項，請重新輸入。
timeout /t 2 >nul
goto :MENU

:SHOW_STATUS_ONLY
call :CHECK_RUNNING
if "%IS_RUNNING%"=="1" (
    echo [狀態] 平台運行中 - %APP_URL%
    exit /b 0
) else (
    echo [狀態] 平台未啟動
    exit /b 1
)

:CHECK_RUNNING
set "IS_RUNNING=0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "if (Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }" >nul 2>&1
if not errorlevel 1 set "IS_RUNNING=1"
exit /b 0

:DO_RESTART
call :STOP_SERVICES
timeout /t 1 >nul
goto :DO_START

:DO_START
call :CHECK_RUNNING
if "%IS_RUNNING%"=="1" (
    echo.
    echo [提示] 平台已經在運行中：%APP_URL%
    if /I NOT "%~2"=="--no-browser" start "" "%APP_URL%"
    if "%~1"=="" pause
    exit /b 0
)

if not exist "%PYTHON_EXE%" (
    echo.
    echo [錯誤] 找不到後端虛擬環境：%PYTHON_EXE%
    echo 請先於 backend 目錄執行 uv sync --frozen
    if "%~1"=="" pause
    exit /b 1
)

echo.
echo [1/3] 清理殘留連接埠 (8765 / 8766)...
call :STOP_SERVICES >nul

echo [2/3] 啟動後端與 AI Bridge 服務...
start "%WIN_TITLE%" /MIN /D "%BACKEND_DIR%" "%PYTHON_EXE%" -m uvicorn app.main:app --host 127.0.0.1 --port 8765

echo [3/3] 等待服務就緒 (%HEALTH_URL%)...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ok = $false; for ($i = 0; $i -lt 45; $i++) { try { $r = Invoke-WebRequest -Uri '%HEALTH_URL%' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { $ok = $true; break } } catch {}; Start-Sleep -Seconds 1 }; if ($ok) { exit 0 } else { exit 1 }"

if errorlevel 1 (
    echo.
    echo [警告] 服務啟動等待逾時，請查看背景視窗「%WIN_TITLE%」的輸出紀錄。
    if "%~1"=="" pause
    exit /b 1
)

echo.
echo [完成] 平台已成功啟動：%APP_URL%
if /I NOT "%~2"=="--no-browser" start "" "%APP_URL%"
if "%~1"=="" pause
exit /b 0

:DO_STOP
echo.
echo 正在關閉平台服務...
call :STOP_SERVICES
call :CHECK_RUNNING
if "%IS_RUNNING%"=="0" (
    echo [完成] 平台與 AI Bridge 已全數關閉 ^(連接埠 8765 / 8766 已釋放^)。
) else (
    echo [警告] 仍有程式佔用 8765 連接埠，請以系統管理員身分再試一次。
)
if "%~1"=="" pause
exit /b 0

:OPEN_BROWSER
call :CHECK_RUNNING
if "%IS_RUNNING%"=="0" (
    echo.
    echo [提示] 平台尚未啟動，請先選擇 [1] 啟動平台。
    pause
    goto :MENU
)
start "" "%APP_URL%"
exit /b 0

:STOP_SERVICES
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "8765, 8766 | ForEach-Object { Get-NetTCPConnection -LocalPort $_ -State Listen -ErrorAction SilentlyContinue | ForEach-Object { taskkill /PID $_.OwningProcess /T /F 2>$null | Out-Null } }"
exit /b 0

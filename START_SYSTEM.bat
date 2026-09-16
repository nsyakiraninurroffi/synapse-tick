@echo off
title SynapseTick - Start All Ecosystem (Desktop + Mobile)
color 0b

echo ================================================================
echo      SYNAPSETICK - START ALL ECOSYSTEM (DESKTOP + MOBILE)
echo ================================================================
echo.

set PATH=%PATH%;C:\Android\sdk\platform-tools
set ADB=C:\Android\sdk\platform-tools\adb.exe

:: 0. Cek apakah Database MySQL (Port 3306) sudah jalan
echo.
echo [1/5] Memeriksa Database MySQL (Port 3306)...
netstat -ano | findstr ":3306" | findstr "LISTENING" >nul
if %ERRORLEVEL% EQU 0 (
    echo       - Database MySQL sudah AKTIF di port 3306.
) else (
    echo       - Menjalankan Database MySQL otomatis via XAMPP...
    start "SynapseTick - MySQL Database" cmd /c "cd /d C:\xampp && mysql_start.bat"
    timeout /t 3 /nobreak >nul
)

:: 1. Setup Reverse Tunnel Port 3001 untuk HP
echo.
echo [2/5] Mengaktifkan koneksi USB ADB Reverse (Port 3001)...
%ADB% -d reverse tcp:3001 tcp:3001 >nul 2>&1
%ADB% -s 631c7603 reverse tcp:3001 tcp:3001 >nul 2>&1
echo       - Reverse tunnel port 3001 aktif (HP dapat akses backend)

:: 2. Cek apakah Backend (Port 3001) sudah jalan
echo.
echo [3/5] Memeriksa Backend Server (Port 3001)...
netstat -ano | findstr ":3001" | findstr "LISTENING" >nul
if %ERRORLEVEL% EQU 0 (
    echo       - Backend sudah AKTIF di port 3001.
) else (
    echo       - Menjalankan Backend Server di jendela terpisah...
    start "SynapseTick - Backend API (3001)" cmd /k "cd /d ""%~dp0codingan\backend"" && npm run dev"
)

:: 3. Cek apakah Frontend Web Desktop (Port 3000) sudah jalan
echo.
echo [4/5] Memeriksa Frontend Web Desktop (Port 3000)...
netstat -ano | findstr ":3000" | findstr "LISTENING" >nul
if %ERRORLEVEL% EQU 0 (
    echo       - Frontend Web Desktop sudah AKTIF di port 3000.
) else (
    echo       - Menjalankan Frontend Web Desktop di jendela terpisah...
    start "SynapseTick - Frontend Web (3000)" cmd /k "cd /d ""%~dp0codingan\frontend"" && npm run dev"
)

:: 4. Buka Browser & Layar Mirroring HP
echo.
echo [5/5] Membuka Dashboard Web dan Mirror Layar HP...
start http://localhost:3000

echo.
echo ================================================================
echo   SIAP PRESENTASI!
echo   - Sisi Kiri: Buka Browser http://localhost:3000 (Web Desktop)
echo   - Sisi Kanan: Jendela HP OPPO Reno4 (Mirroring Mobile)
echo ================================================================
echo.

"C:\Android\scrcpy-bin\scrcpy-win64-v3.1\scrcpy.exe" -d --window-title "SynapseTick - Mobile (OPPO Reno4)" --max-fps 60 --always-on-top

pause

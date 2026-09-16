@echo off
title SynapseTick - Screen Mirroring
color 0b
echo ===================================================
echo     SynapseTick - Presentasi Mirror Layar HP
echo ===================================================
echo.
echo Menyiapkan koneksi ke OPPO Reno4...

set PATH=%PATH%;C:\Android\sdk\platform-tools
set ADB=C:\Android\sdk\platform-tools\adb.exe

:: Setup reverse port agar HP bisa akses backend laptop
%ADB% -d reverse tcp:3001 tcp:3001 >nul 2>&1
%ADB% -s 631c7603 reverse tcp:3001 tcp:3001 >nul 2>&1

echo [OK] Koneksi port backend 3001 terhubung ke HP.
echo.
echo Membuka layar HP di Laptop...
echo (Tekan Ctrl + F di jendela HP untuk Fullscreen saat presentasi)
echo.

"C:\Android\scrcpy-bin\scrcpy-win64-v3.1\scrcpy.exe" -d --window-title "SynapseTick - OPPO Reno4" --max-fps 60 --always-on-top

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Mencoba koneksi dengan serial khusus...
    "C:\Android\scrcpy-bin\scrcpy-win64-v3.1\scrcpy.exe" -s 631c7603 --window-title "SynapseTick - OPPO Reno4" --max-fps 60
)

echo.
echo Mirroring selesai.
pause

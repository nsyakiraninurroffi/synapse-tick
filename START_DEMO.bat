@echo off
title SynapseTick - Mode Demo (cepat, untuk rekam video)
echo Pastikan MySQL di XAMPP sudah Start dan server lama sudah ditutup.
netstat -ano | findstr ":3000 " | findstr "LISTENING" >nul && (echo Port 3000 masih dipakai. Tutup jendela Frontend lama dulu. & pause & exit /b 1)
netstat -ano | findstr ":3001 " | findstr "LISTENING" >nul || start "SynapseTick - Backend API (3001)" cmd /k "cd /d ""%~dp0codingan\backend"" && npm run dev"
cd /d "%~dp0codingan\frontend"
echo Menyusun aplikasi web, tunggu 1-3 menit...
call npm install --no-audit --no-fund || (pause & exit /b 1)
call npm run build || (pause & exit /b 1)
start "SynapseTick - Frontend Web (3000)" cmd /k "npm run start"
timeout /t 5 /nobreak >nul
start http://localhost:3000

@echo off
title Aplikasi PT Prayoga
cd /d "%~dp0"
echo ================================================
echo   Aplikasi Web Buatan PT Prayoga
echo   Mesin AI: Nusantara Forge
echo ================================================
echo.
where py >nul 2>nul
if %errorlevel%==0 (
    echo Menjalankan dengan Python Launcher (py)...
    py -3 jalankan.py
    goto selesai
)
where python >nul 2>nul
if %errorlevel%==0 (
    echo Menjalankan dengan python...
    python jalankan.py
    goto selesai
)
echo [PERHATIAN] Python tidak ditemukan di komputer ini.
echo Aplikasi tetap bisa dibuka tanpa Python:
echo   1. Buka Chrome atau Edge (jendela kosong).
echo   2. Seret file index.html dari folder ini ke jendela
echo      browser, lalu lepas. Atau tekan Ctrl+O di browser
echo      dan pilih index.html.
echo JANGAN klik dua kali index.html dari Explorer - Windows
echo memblokir HTML hasil unduhan. Itu normal, bukan virus,
echo dan Windows Security TIDAK perlu dimatikan.
echo Bila ingin cara Python, pasang Python 3.9+ dari
echo https://www.python.org/downloads/ dan centang
echo "Add python.exe to PATH", lalu klik MULAI.bat ini lagi.
echo.
pause
exit /b 0
:selesai
echo.
echo Aplikasi ditutup.
pause

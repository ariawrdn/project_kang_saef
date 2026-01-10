@echo off
echo ========================================
echo    SISTEM INVENTORI BARANG - CHECK
echo ========================================
echo.

echo [1/5] Checking Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [X] Node.js not found! Please install Node.js first.
    goto :end
) else (
    echo [OK] Node.js installed
)

echo.
echo [2/5] Checking npm packages...
if not exist "node_modules\" (
    echo [X] Dependencies not installed
    echo [!] Running: npm install
    npm install
) else (
    echo [OK] Dependencies installed
)

echo.
echo [3/5] Checking credentials.json...
if not exist "credentials.json" (
    echo [X] credentials.json NOT FOUND!
    echo [!] Please download from Google Cloud Console
    echo [!] Read: CREDENTIALS_GUIDE.md
) else (
    echo [OK] credentials.json found
)

echo.
echo [4/5] Checking .env file...
if not exist ".env" (
    echo [X] .env NOT FOUND!
) else (
    echo [OK] .env found
)

echo.
echo [5/5] Checking spreadsheet setup...
echo [!] Make sure you have shared the spreadsheet to:
echo     penjualan-saef@penjualan-483703.iam.gserviceaccount.com
echo.

echo ========================================
echo           SETUP COMPLETE CHECK
echo ========================================
echo.
echo Next steps:
echo 1. If credentials.json missing, download it from Google Cloud
echo 2. Share spreadsheet to service account email
echo 3. Run: npm start
echo 4. Open: http://localhost:3000
echo.

:end
pause

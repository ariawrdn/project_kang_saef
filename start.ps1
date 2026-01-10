# Script untuk menjalankan aplikasi dengan bypass SSL

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Sistem Inventori Barang - Startup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check credentials.json
if (-Not (Test-Path "credentials.json")) {
    Write-Host "[WARNING] File credentials.json tidak ditemukan!" -ForegroundColor Yellow
    Write-Host "Silakan baca CREDENTIALS_GUIDE.md untuk panduan lengkap" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Tekan Ctrl+C untuk keluar, atau Enter untuk lanjut tanpa credentials (akan error)" -ForegroundColor Red
    Read-Host
}

# Set environment variable untuk bypass SSL
$env:NODE_TLS_REJECT_UNAUTHORIZED = "0"

Write-Host "[INFO] Bypass SSL Certificate: ENABLED" -ForegroundColor Green
Write-Host "[INFO] Starting server..." -ForegroundColor Green
Write-Host ""

# Start the application
node app.js

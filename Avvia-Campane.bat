@echo off
setlocal
cd /d "%~dp0"
where npm >nul 2>&1
if errorlevel 1 (
  echo Node.js e npm non sono disponibili nel PATH.
  pause
  exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -Command "$c = New-Object Net.Sockets.TcpClient; try { $c.Connect('127.0.0.1',8080); exit 0 } catch { exit 1 } finally { $c.Dispose() }"
if not errorlevel 1 (
  echo Campane e' gia' in esecuzione. Apro l'interfaccia...
  start "" "http://127.0.0.1:8080"
  exit /b 0
)

start "Campane - server" cmd /k "cd /d ""%~dp0"" && npm run dev"
echo Avvio Campane, attendo il server...
timeout /t 4 /nobreak >nul
start "" "http://127.0.0.1:8080"
endlocal

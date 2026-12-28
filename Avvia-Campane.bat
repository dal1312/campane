@echo off
setlocal
cd /d "%~dp0"
where npm >nul 2>&1
if errorlevel 1 (
  echo Node.js e npm non sono disponibili nel PATH.
  pause
  exit /b 1
)

node -e "fetch('http://127.0.0.1:4320').then(async r=>process.exit(r.ok&&(await r.text()).includes('Campane')?0:1)).catch(()=>process.exit(1))" >nul 2>&1
if not errorlevel 1 goto open_app

powershell -NoProfile -ExecutionPolicy Bypass -Command "if (Get-NetTCPConnection -LocalPort 4320 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }" >nul 2>&1
if not errorlevel 1 goto wait_for_existing

rem La directory viene creata in modo atomico: evita due avvii simultanei.
set "START_LOCK=%TEMP%\Campane-Vite-4320.starting"
2>nul md "%START_LOCK%"
if errorlevel 1 goto wait_for_other_start

echo Avvio Campane...
start "Campane - server" cmd /k "cd /d ""%~dp0"" && npm run dev"
node -e "const end=Date.now()+60000;const check=async()=>{try{const r=await fetch('http://127.0.0.1:4320');const t=await r.text();if(r.ok&&t.includes('Campane'))process.exit(0)}catch{}if(Date.now()>=end)process.exit(1);setTimeout(check,500)};check()" >nul 2>&1
set "SERVER_READY=%errorlevel%"
rd "%START_LOCK%" >nul 2>&1
if "%SERVER_READY%"=="0" goto open_app

echo Il server Campane non ha occupato la porta 4320 entro 60 secondi.
echo Controlla la finestra "Campane - server" per il messaggio di errore.
exit /b 1

:wait_for_other_start
echo Un avvio di Campane e' gia' in corso; attendo il server...
node -e "const end=Date.now()+60000;const check=async()=>{try{const r=await fetch('http://127.0.0.1:4320');const t=await r.text();if(r.ok&&t.includes('Campane'))process.exit(0)}catch{}if(Date.now()>=end)process.exit(1);setTimeout(check,500)};check()" >nul 2>&1
if not errorlevel 1 goto open_app
echo Nessun server e' comparso sulla porta 4320 entro 60 secondi.
echo Se l'avvio precedente si e' interrotto, chiudilo e riprova.
exit /b 1

:wait_for_existing
echo La porta 4320 e' occupata; verifico se Campane sta terminando l'avvio...
node -e "const end=Date.now()+60000;const check=async()=>{try{const r=await fetch('http://127.0.0.1:4320');const t=await r.text();if(r.ok&&t.includes('Campane'))process.exit(0)}catch{}if(Date.now()>=end)process.exit(1);setTimeout(check,500)};check()" >nul 2>&1
if not errorlevel 1 goto open_app
echo La porta 4320 e' usata da un processo che non presenta Campane.
echo Chiudi quel processo o libera la porta prima di avviare Campane.
exit /b 1

:open_app
echo Campane e' pronta. Apro l'interfaccia...
start "" "http://127.0.0.1:4320"
exit /b 0

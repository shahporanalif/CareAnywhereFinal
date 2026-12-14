@echo off
setlocal
cd /d "%~dp0frontEnd\react" || exit /b 1
node -e "const url='http://localhost:5173';const get=path=>fetch(url+path,{redirect:'error',signal:AbortSignal.timeout(6000)});(async()=>{const res=await get('/');const html=await res.text();if(!html.includes('<title>CareAnywhere'))return;const s=await (await get('/api/local/status')).json();if(Number.isInteger(s.chunks)&&typeof s.qwen==='string')process.exitCode=10})().catch(e=>{process.exitCode=e.cause?.code==='ECONNREFUSED'?11:12})"
if "%errorlevel%"=="10" (
    echo CareAnywhere is already running at http://localhost:5173/
    if /i not "%~1"=="--no-open" start "" "http://localhost:5173/"
    exit /b 0
)
if not "%errorlevel%"=="11" (
    echo Cannot verify CareAnywhere on port 5173. Check the existing server and try again.
    exit /b 1
)
call npm.cmd run preview -- --host localhost --port 5173 --strictPort --open
exit /b %errorlevel%

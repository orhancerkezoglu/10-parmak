@echo off
rem 10 Parmak - on parmak klavye calisma programi (web surumu)
rem Programi Edge ya da Chrome'da uygulama penceresi olarak acar.
set "SAYFA=%~dp0web\index.html"
set "URL=file:///%SAYFA:\=/%"
where msedge >nul 2>nul && (start "" msedge --app="%URL%" & goto :eof)
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="%URL%" & goto :eof)
if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --app="%URL%" & goto :eof)
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app="%URL%" & goto :eof)
if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" (start "" "%LocalAppData%\Google\Chrome\Application\chrome.exe" --app="%URL%" & goto :eof)
start "" "%SAYFA%"

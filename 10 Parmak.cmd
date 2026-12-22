@echo off
rem 10 Parmak - on parmak klavye calisma programi (web surumu)
rem Programi Edge ya da Chrome'da uygulama penceresi olarak acar.
set "SAYFA=%~dp0web\index.html"
set "URL=file:///%SAYFA:\=/%"
rem Agda yaris: ayni agdaki bilgisayarlarla yarisabilmek icin gizli calisan kucuk yardimci.
rem Program penceresi kapaninca kendiliginden sonlanir. Dosya yoksa program yine calisir.
set "YARDIMCI=%~dp0ag_yardimcisi.ps1"
set /a KAPI=20000+%RANDOM%
set "ANAHTAR=%RANDOM%x%RANDOM%x%RANDOM%x%RANDOM%"
set "URL=%URL%#ag=%KAPI%.%ANAHTAR%"
if exist "%YARDIMCI%" start "" /min "%SystemRoot%\System32\conhost.exe" "%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%YARDIMCI%" -Port %KAPI% -Anahtar %ANAHTAR%
where msedge >nul 2>nul && (start "" msedge --app="%URL%" & goto :eof)
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="%URL%" & goto :eof)
if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --app="%URL%" & goto :eof)
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app="%URL%" & goto :eof)
if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" (start "" "%LocalAppData%\Google\Chrome\Application\chrome.exe" --app="%URL%" & goto :eof)
start "" "%SAYFA%"

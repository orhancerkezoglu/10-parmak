$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$stage = Join-Path $env:TEMP '10parmak_build'
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Path $stage | Out-Null

$zipPath = Join-Path $stage '10parmak_paket.zip'
$cmdSrc = Join-Path $root '10 Parmak.cmd'
$webSrc = Join-Path $root 'web'
$agSrc = Join-Path $root 'ag_yardimcisi.ps1'

Compress-Archive -Path $cmdSrc, $agSrc, $webSrc -DestinationPath $zipPath -CompressionLevel Optimal -Force

$kurCmd = @'
@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0kur.ps1" -Paket "%~dp010parmak_paket.zip"
'@
Set-Content -Path (Join-Path $stage 'kur.cmd') -Value $kurCmd -Encoding ASCII

$kurPs1 = @'
param(
  [string]$Paket
)
$ErrorActionPreference = 'Stop'
$hedef = Join-Path $env:LocalAppData '10Parmak'
if (-not (Test-Path $hedef)) { New-Item -ItemType Directory -Path $hedef -Force | Out-Null }

Write-Host "10 Parmak kuruluyor: $hedef"
if (Get-Command Expand-Archive -ErrorAction SilentlyContinue) {
  Expand-Archive -Path $Paket -DestinationPath $hedef -Force
} else {
  try {
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = [System.IO.Compression.ZipFile]::OpenRead($Paket)
    foreach ($entry in $zip.Entries) {
      $dest = Join-Path $hedef $entry.FullName
      if ($entry.FullName.EndsWith('/') -or $entry.FullName.EndsWith('\')) {
        if (-not (Test-Path $dest)) { New-Item -ItemType Directory -Path $dest -Force | Out-Null }
      } else {
        $dir = Split-Path -Parent $dest
        if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
        [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $dest, $true)
      }
    }
    $zip.Dispose()
  } catch {
    $sh = New-Object -ComObject Shell.Application
    $sh.NameSpace($hedef).CopyHere($sh.NameSpace($Paket).Items(), 16)
  }
}

$ws = New-Object -ComObject WScript.Shell
$desktops = @(
  [Environment]::GetFolderPath('Desktop'),
  [Environment]::GetFolderPath('DesktopDirectory'),
  $ws.SpecialFolders('Desktop')
) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -Unique

$targets = @()
foreach ($d in $desktops) { $targets += (Join-Path $d '10 Parmak.lnk') }
$programs = [Environment]::GetFolderPath('Programs')
if ($programs -and (Test-Path $programs)) {
  $targets += (Join-Path $programs '10 Parmak.lnk')
}

$cmdPath = Join-Path $hedef '10 Parmak.cmd'
$icoPath = Join-Path $hedef 'web\img\10parmak.ico'
foreach ($lnk in ($targets | Select-Object -Unique)) {
  $sc = $ws.CreateShortcut($lnk)
  $sc.TargetPath = $cmdPath
  $sc.WorkingDirectory = $hedef
  $sc.WindowStyle = 7
  $sc.IconLocation = "$icoPath,0"
  $sc.Description = '10 Parmak Klavye Calisma Programi'
  $sc.Save()
}

Write-Host 'Kurulum tamamlandi! Masaustundeki "10 Parmak" kisayolundan baslatabilirsiniz.'
Start-Process -FilePath $cmdPath -WorkingDirectory $hedef -WindowStyle Minimized
'@
Set-Content -Path (Join-Path $stage 'kur.ps1') -Value $kurPs1 -Encoding UTF8

$outExe = Join-Path $root '10_Parmak_Kurulum.exe'
$sedPath = Join-Path $stage 'paket.sed'
$sed = @"
[Version]
Class=IEXPRESS
SEDVersion=3
[Options]
PackagePurpose=InstallApp
ShowInstallProgramWindow=0
HideExtractAnimation=0
UseLongFileName=1
InsideCompressed=0
CAB_FixedSize=0
CAB_ResvCodeSigning=0
RebootMode=N
InstallPrompt=10 Parmak Klavye Calisma Programini kurmak istiyor musunuz?
DisplayLicense=
FinishMessage=10 Parmak kurulumu tamamlandi! Masaustune kisayol eklendi.
TargetName=$outExe
FriendlyName=10 Parmak Kurulum
AppLaunched=cmd.exe /c kur.cmd
PostInstallCmd=<None>
AdminQuietInstCmd=
UserQuietInstCmd=
SourceFiles=SourceFiles
[Strings]
FILE0=kur.cmd
FILE1=kur.ps1
FILE2=10parmak_paket.zip
[SourceFiles]
SourceFiles0=$stage\
[SourceFiles0]
%FILE0%=
%FILE1%=
%FILE2%=
"@
Set-Content -Path $sedPath -Value $sed -Encoding ASCII

$proc = Start-Process -FilePath "$env:SystemRoot\System32\iexpress.exe" -ArgumentList "/N", $sedPath -Wait -PassThru
if ($proc.ExitCode -ne 0 -or -not (Test-Path $outExe)) {
  throw "IExpress basarisiz oldu (ExitCode=$($proc.ExitCode))"
}

Remove-Item $stage -Recurse -Force -ErrorAction SilentlyContinue
Get-Item $outExe | Select-Object Name, Length, LastWriteTime
